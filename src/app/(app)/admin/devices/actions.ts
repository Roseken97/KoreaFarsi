"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { PLATFORM_MODES, type MaxDevices, type PlatformMode } from "@/lib/devices/limits";
import { fmt } from "@/lib/i18n/config";
import { issueLicence } from "@/lib/licences/server";
import { generateLicenceCode } from "@/lib/licences/code";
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

/** Temporarily revokes or restores only a non-burned licence. */
export async function setLicenceStatus(userId: string, status: "active" | "revoked"): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };
  const previous = status === "active" ? "revoked" : "active";
  const { data, error } = await ctx.store.from("licences").update({ status })
    .eq("user_id", userId).eq("status", previous).select("id");
  if (error) {
    console.error("[admin] licence status:", error.message);
    return { ok: false, error: "generic" };
  }
  if (data?.length !== 1) return { ok: false, error: "invalid" };
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users/licences");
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
  let changed = 0;
  const previous = status === "active" ? "revoked" : "active";
  for (const part of chunks(targets)) {
    const { data, error } = await ctx.store.from("licences").update({ status }).in("user_id", part).eq("status", previous).select("id");
    changed += data?.length ?? 0;
    if (error) {
      console.error("[admin] bulk licence status:", error.message);
      return { ok: false, error: "generic" };
    }
  }
  revalidatePath("/admin/users", "layout");
  revalidatePath("/admin/devices");
  return { ok: true, count: changed };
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

/** Permanently burns the current code. No replacement is issued here. */
export async function burnUserLicence(userId: string): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };
  const { data, error } = await ctx.store.rpc("admin_burn_licence", { p_user: userId, p_admin: ctx.admin.id });
  if (error || data !== true) {
    if (error) console.error("[admin] burn licence:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  revalidatePath("/admin/users/licences");
  revalidatePath("/admin/devices");
  revalidatePath("/account/devices");
  return { ok: true };
}

/** Issues a licence by hand (a payment confirmed outside /admin/orders, or an earlier buyer). */
export async function issueLicenceByEmail(email: string, holderName: string, options?: { maxDevices?: MaxDevices; platformMode?: PlatformMode; code?: string }): Promise<AdminResult> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "forbidden" };
  const { data: userId } = await ctx.store.rpc("user_id_by_email", { p_email: email });
  if (typeof userId !== "string") return { ok: false, error: "no_account" };
  const holder = holderName.trim().slice(0, 120);
  if (!holder) return { ok: false, error: "invalid" };
  const manualCode = options?.code?.trim().toUpperCase() || undefined;
  if (manualCode && !/^KF-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(manualCode)) return { ok: false, error: "invalid" };
  const maxDevices = options?.maxDevices === 1 ? 1 : 2;
  const platformMode = PLATFORM_MODES.includes(options?.platformMode as PlatformMode) ? (options!.platformMode as PlatformMode) : "any";
  const { data: existing, error: lookupError } = await ctx.store.from("licences").select("id,status").eq("user_id", userId).neq("status", "replaced").maybeSingle();
  if (lookupError) return { ok: false, error: "generic" };
  let licence: { code: string; holder_name: string } | null = null;
  let created = false;
  if (existing?.status === "burned") {
    for (let attempt = 0; attempt < (manualCode ? 1 : 3); attempt++) {
      const code = manualCode ?? generateLicenceCode();
      const { data: newId, error } = await ctx.store.rpc("admin_reissue_burned_licence", {
        p_user: userId, p_admin: ctx.admin.id, p_code: code, p_holder: holder,
        p_max: maxDevices, p_mode: platformMode,
      });
      if (typeof newId === "string") {
        const { data } = await ctx.store.from("licences").select("code,holder_name").eq("id", newId).single();
        licence = data;
        created = true;
        break;
      }
      if (error?.code !== "23505") {
        if (error) console.error("[admin] reissue burned licence:", error.message);
        return { ok: false, error: "generic" };
      }
    }
    if (!licence) return { ok: false, error: "generic" };
  } else {
    if (existing) return { ok: false, error: "invalid" };
    const issued = await issueLicence(ctx.store, { userId, holderName: holder, issuedBy: ctx.admin.id, maxDevices, platformMode, code: manualCode });
    if (!issued || !issued.created) return { ok: false, error: "generic" };
    licence = issued.licence;
    created = true;
  }
  if (created && licence) {
    const m = await messagesFor(null);
    await openTicketForUser(ctx.store, {
      userId,
      category: "billing",
      subject: m.systemTickets.licenceSubject,
      body: fmt(m.systemTickets.licenceBody, { name: licence.holder_name, code: licence.code }),
    }).catch((err) => console.error("[admin/devices] licence ticket:", err));
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users/licences");
  revalidatePath("/admin/devices");
  return { ok: true, code: licence!.code };
}
