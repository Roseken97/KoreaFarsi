"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { PLATFORM_MODES, type MaxDevices, type PlatformMode } from "@/lib/devices/limits";
import { fmt } from "@/lib/i18n/config";
import { issueLicence, replaceLicence } from "@/lib/licences/server";
import { messagesFor, openTicketForUser } from "@/lib/tickets/system";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AdminResult = { ok: true; code?: string; removed?: number; count?: number } | { ok: false; error: "forbidden" | "no_account" | "invalid" | "generic" };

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

/** Bulk actions take the user ids to change, or "all" for every current licence. */
export type LicenceScope = string[] | "all";
const CHUNK = 100;
const MAX_TARGETS = 5000;

const chunks = <T,>(items: T[], size = CHUNK) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** The account ids whose current (not burned) licence a bulk action applies to. */
async function licenceTargets(store: NonNullable<ReturnType<typeof supabaseAdmin>>, scope: LicenceScope): Promise<string[] | null> {
  if (scope !== "all" && (!Array.isArray(scope) || scope.length > MAX_TARGETS || !scope.every((id) => UUID.test(id)))) return null;
  if (scope === "all") {
    const { data, error } = await store.from("licences").select("user_id").neq("status", "replaced").limit(MAX_TARGETS);
    return error ? null : (data ?? []).map((r) => r.user_id as string);
  }
  const found: string[] = [];
  for (const part of chunks([...new Set(scope)])) {
    const { data, error } = await store.from("licences").select("user_id").neq("status", "replaced").in("user_id", part);
    if (error) return null;
    found.push(...(data ?? []).map((r) => r.user_id as string));
  }
  return found;
}

/** Switches many licences (or all of them) between one and two devices; licences going to one device free their extra device. */
export async function setLicenceMaxDevicesBulk(scope: LicenceScope, max: MaxDevices): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (max !== 1 && max !== 2) return { ok: false, error: "invalid" };
  const targets = await licenceTargets(ctx.store, scope);
  if (!targets) return { ok: false, error: "invalid" };

  let removed = 0;
  if (max === 1) {
    // A licence with two active devices goes through the database function so its extra device is freed atomically.
    const crowded = new Map<string, number>();
    for (const part of chunks(targets)) {
      const { data } = await ctx.store.from("account_devices").select("user_id").is("removed_at", null).in("user_id", part);
      for (const d of data ?? []) crowded.set(d.user_id as string, (crowded.get(d.user_id as string) ?? 0) + 1);
    }
    const multi = [...crowded].filter(([, n]) => n > 1).map(([id]) => id);
    for (const part of chunks(multi, 10)) {
      const results = await Promise.all(part.map((id) => ctx.store.rpc("admin_set_max_devices", { p_user: id, p_max: 1 })));
      for (const r of results) {
        if (r.error || typeof r.data !== "number" || r.data < 0) {
          console.error("[admin] bulk max devices:", r.error?.message);
          return { ok: false, error: "generic" };
        }
        removed += r.data;
      }
    }
  }
  for (const part of chunks(targets)) {
    // "One mobile and one desktop" needs two seats: a licence going to one device goes back to "any".
    if (max === 1) await ctx.store.from("licences").update({ platform_mode: "any" }).in("user_id", part).eq("platform_mode", "split");
    const { error } = await ctx.store.from("licences").update({ max_devices: max }).in("user_id", part).neq("status", "replaced");
    if (error) {
      console.error("[admin] bulk max devices:", error.message);
      return { ok: false, error: "generic" };
    }
  }
  revalidatePath("/admin/users", "layout");
  revalidatePath("/admin/devices");
  return { ok: true, count: targets.length, removed };
}

/** Sets the install place (any / mobile / desktop / split) on many licences, or all of them; unfitting devices are freed. */
export async function setLicencePlatformModeBulk(scope: LicenceScope, mode: PlatformMode): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!PLATFORM_MODES.includes(mode)) return { ok: false, error: "invalid" };
  const targets = await licenceTargets(ctx.store, scope);
  if (!targets) return { ok: false, error: "invalid" };

  let removed = 0;
  for (const part of chunks(targets, 10)) {
    const results = await Promise.all(part.map((id) => ctx.store.rpc("admin_set_platform_mode", { p_user: id, p_mode: mode })));
    for (const r of results) {
      if (r.error || typeof r.data !== "number" || r.data < 0) {
        console.error("[admin] bulk platform mode:", r.error?.message);
        return { ok: false, error: "generic" };
      }
      removed += r.data;
    }
  }
  revalidatePath("/admin/users", "layout");
  revalidatePath("/admin/devices");
  return { ok: true, count: targets.length, removed };
}

/** Activates (restores) or deactivates (revokes) many licences, or all of them, at once. */
export async function setLicenceStatusBulk(scope: LicenceScope, status: "active" | "revoked"): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (status !== "active" && status !== "revoked") return { ok: false, error: "invalid" };
  const targets = await licenceTargets(ctx.store, scope);
  if (!targets) return { ok: false, error: "invalid" };
  for (const part of chunks(targets)) {
    const { error } = await ctx.store.from("licences").update({ status }).in("user_id", part).neq("status", "replaced");
    if (error) {
      console.error("[admin] bulk licence status:", error.message);
      return { ok: false, error: "generic" };
    }
  }
  revalidatePath("/admin/users", "layout");
  revalidatePath("/admin/devices");
  return { ok: true, count: targets.length };
}

/**
 * Sets where a licence may be installed: any, mobile only, desktop only, or one of each ("split", which also
 * makes it two-device). Devices that no longer fit are freed (the count comes back as `removed`).
 */
export async function setLicencePlatformMode(userId: string, mode: PlatformMode): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId) || !PLATFORM_MODES.includes(mode)) return { ok: false, error: "invalid" };
  const { data, error } = await ctx.store.rpc("admin_set_platform_mode", { p_user: userId, p_mode: mode });
  if (error || typeof data !== "number" || data < 0) {
    if (error) console.error("[admin] licence platform mode:", error.message);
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

/** Burns the current licence only. Issuing a new licence is a separate action. */
export async function burnUserLicence(userId: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };

  const { error } = await ctx.store
    .from("licences")
    .update({ status: "replaced", replaced_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("status", "active");

  if (error) {
    console.error("[admin/devices] burn licence:", error.message);
    return { ok: false, error: "generic" };
  }

  await ctx.store.from("account_devices").delete().eq("user_id", userId);
  await ctx.store.from("account_sessions").delete().eq("user_id", userId);
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  revalidatePath("/admin/devices");
  return { ok: true };
}

/** Issues a licence by hand (a payment confirmed outside /admin/orders, or an earlier buyer). */
export async function issueLicenceByEmail(email: string, holderName: string, options?: { maxDevices?: MaxDevices; platformMode?: PlatformMode }): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const { data: userId } = await ctx.store.rpc("user_id_by_email", { p_email: email });
  if (typeof userId !== "string") return { ok: false, error: "no_account" };
  const maxDevices = options?.maxDevices === 1 ? 1 : 2;
  const platformMode = PLATFORM_MODES.includes(options?.platformMode as PlatformMode) ? (options!.platformMode as PlatformMode) : "any";
  const issued = await issueLicence(ctx.store, { userId, holderName, issuedBy: ctx.admin.id, maxDevices, platformMode });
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
