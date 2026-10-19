"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { generateLicenceCode } from "@/lib/licences/code";
import { issueLicence } from "@/lib/licences/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AdminResult = { ok: true; code?: string } | { ok: false; error: "forbidden" | "no_account" | "generic" };

async function context() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? { admin, store } : null;
}

/**
 * Support reset (lost phone, new device): frees the device the licence is
 * active on, so the owner's next device activates with the licence code again.
 */
export async function resetAccountDevices(userId: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const { error } = await ctx.store.from("account_devices").delete().eq("user_id", userId);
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
  const { error } = await ctx.store.from("licences").update({ status }).eq("user_id", userId);
  if (error) {
    console.error("[admin] licence status:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath("/admin/devices");
  return { ok: true };
}

/** Replaces a leaked licence code. The device it is active on keeps working. */
export async function renewLicenceCode(userId: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const code = generateLicenceCode();
  const { error } = await ctx.store.from("licences").update({ code }).eq("user_id", userId);
  if (error) {
    console.error("[admin] renew licence code:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath("/admin/devices");
  return { ok: true, code };
}

/** Issues a licence by hand (a payment confirmed outside /admin/orders, or an earlier buyer). */
export async function issueLicenceByEmail(email: string, holderName: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const { data: userId } = await ctx.store.rpc("user_id_by_email", { p_email: email });
  if (typeof userId !== "string") return { ok: false, error: "no_account" };
  const issued = await issueLicence(ctx.store, { userId, holderName, issuedBy: ctx.admin.id });
  if (!issued) return { ok: false, error: "generic" };
  revalidatePath("/admin/devices");
  return { ok: true, code: issued.licence.code };
}
