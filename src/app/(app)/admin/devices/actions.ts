"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import type { MaxDevices } from "@/lib/devices/limits";
import { fmt } from "@/lib/i18n/config";
import { issueLicence, replaceLicence } from "@/lib/licences/server";
import { messagesFor, openTicketForUser } from "@/lib/tickets/system";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AdminResult = { ok: true; code?: string; removed?: number } | { ok: false; error: "forbidden" | "no_account" | "invalid" | "generic" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function context() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? { admin, store } : null;
}

/**
 * Support reset (lost phone, new device): frees every device the licence is
 * active on, so the owner's next devices activate with the licence code again.
 */
export async function resetAccountDevices(userId: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const { error } = await ctx.store.from("account_devices").delete().eq("user_id", userId);
  if (!error) await ctx.store.from("account_sessions").delete().eq("user_id", userId);
  const { error: logError } = error ? { error: null } : await ctx.store.from("device_events").insert({ user_id: userId, device_id: "admin", kind: "reset" });
  if (error || logError) {
    console.error("[admin] reset devices:", (error ?? logError)?.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath("/admin/devices");
  return { ok: true };
}

/** Revokes a licence (every device is blocked) or restores it. */
export async function setLicenceStatus(userId: string, status: "active" | "revoked"): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const { error } = await ctx.store.from("licences").update({ status }).eq("user_id", userId).neq("status", "replaced");
  if (error) {
    console.error("[admin] licence status:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath("/admin/devices");
  return { ok: true };
}

/**
 * Switches a licence between one device and two devices at the same time. Going down to one keeps the
 * device used most recently and frees the other (the count freed comes back as `removed`).
 */
export async function setLicenceMaxDevices(userId: string, max: MaxDevices): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId) || (max !== 1 && max !== 2)) return { ok: false, error: "invalid" };
  const { data, error } = await ctx.store.rpc("admin_set_max_devices", { p_user: userId, p_max: max });
  if (error || typeof data !== "number" || data < 0) {
    if (error) console.error("[admin] licence max devices:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/devices");
  return { ok: true, removed: data };
}

/** Frees one registered device of a licence (by its device row) and signs that browser out. */
export async function removeLicenceDevice(userId: string, deviceRowId: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId) || !UUID.test(deviceRowId)) return { ok: false, error: "invalid" };
  const { data, error } = await ctx.store.rpc("admin_remove_device", { p_user: userId, p_device_row: deviceRowId });
  if (error || data !== true) {
    if (error) console.error("[admin] remove device:", error.message);
    return { ok: false, error: error ? "generic" : "invalid" };
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/devices");
  return { ok: true };
}

/**
 * Burns the account's licence and issues a new one in its place. The old code stops working, the
 * new licence carries over the holder, device limit and purchase, and the user gets the new code in
 * a ticket. With `keepDevices` their registered devices keep working; without it they activate again.
 */
export async function replaceUserLicence(userId: string, keepDevices: boolean): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };
  const replaced = await replaceLicence(ctx.store, { userId, issuedBy: ctx.admin.id, keepDevices });
  if (!replaced) return { ok: false, error: "generic" };

  const m = await messagesFor(null);
  await openTicketForUser(ctx.store, {
    userId,
    category: "billing",
    subject: m.systemTickets.licenceReplacedSubject,
    body: fmt(keepDevices ? m.systemTickets.licenceReplacedBody : m.systemTickets.licenceReplacedResetBody, {
      name: replaced.licence.holder_name,
      code: replaced.licence.code,
      old: replaced.previousCode,
    }),
  }).catch((err) => console.error("[admin/devices] replaced-licence ticket:", err));

  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  revalidatePath("/admin/devices");
  return { ok: true, code: replaced.licence.code };
}

/** Issues a licence by hand (a payment confirmed outside /admin/orders, or an earlier buyer). */
export async function issueLicenceByEmail(email: string, holderName: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const { data: userId } = await ctx.store.rpc("user_id_by_email", { p_email: email });
  if (typeof userId !== "string") return { ok: false, error: "no_account" };
  const issued = await issueLicence(ctx.store, { userId, holderName, issuedBy: ctx.admin.id });
  if (!issued) return { ok: false, error: "generic" };
  if (issued.created) {
    const m = await messagesFor(null);
    await openTicketForUser(ctx.store, {
      userId,
      category: "billing",
      subject: m.systemTickets.licenceSubject,
      body: fmt(m.systemTickets.licenceBody, { name: issued.licence.holder_name, code: issued.licence.code }),
    }).catch((err) => console.error("[admin/devices] licence ticket:", err));
  }
  revalidatePath("/admin/devices");
  return { ok: true, code: issued.licence.code };
}
