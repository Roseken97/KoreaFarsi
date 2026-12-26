import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { asMaxDevices, asPlatformMode, type DevicePlatform, asDevicePlatform, type MaxDevices, type PlatformMode } from "@/lib/devices/limits";
import { generateLicenceCode } from "./code";

export type Licence = {
  id: string;
  user_id: string;
  code: string;
  holder_name: string;
  /** A burned (replaced) licence is never returned by these helpers; see getLicenceHistory. */
  status: "active" | "revoked";
  max_devices: MaxDevices;
  platform_mode: PlatformMode;
  issued_at: string;
  activated_at: string | null;
  product_id: string | null;
};

const LICENCE_COLUMNS = "id, user_id, product_id, code, holder_name, status, max_devices, platform_mode, issued_at, activated_at";

const toLicence = (row: unknown): Licence => {
  const l = row as Licence;
  return { ...l, max_devices: asMaxDevices(l.max_devices), platform_mode: asPlatformMode(l.platform_mode) };
};

/** The signed-in user's licence, or null (no licence yet, or Supabase not configured). */
export async function getMyLicence(): Promise<Licence | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("licences").select(LICENCE_COLUMNS).neq("status", "replaced").order("issued_at", { ascending: false }).limit(1).maybeSingle();
  return data ? toLicence(data) : null;
}

/**
 * Issues a licence to an account (service role), or returns the one it already has.
 * A new licence clears the account's earlier device seats, so its first device
 * activates with the code like every later one.
 */
export async function issueLicence(
  admin: SupabaseClient,
  {
    userId,
    holderName,
    purchaseRequestId,
    issuedBy,
    maxDevices,
    platformMode,
    productId,
  }: { userId: string; holderName: string; purchaseRequestId?: string | null; issuedBy: string; maxDevices?: MaxDevices; platformMode?: PlatformMode; productId?: string | null },
): Promise<{ licence: Licence; created: boolean } | null> {
  let existingQuery = admin.from("licences").select(LICENCE_COLUMNS).eq("user_id", userId).neq("status", "replaced");
  existingQuery = productId ? existingQuery.eq("product_id", productId) : existingQuery.is("product_id", null);
  const { data: existing } = await existingQuery.order("issued_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) return { licence: toLicence(existing), created: false };

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await admin
      .from("licences")
      .insert({
        user_id: userId,
        product_id: productId ?? null,
        code: generateLicenceCode(),
        holder_name: holderName.trim().slice(0, 120) || "-",
        purchase_request_id: purchaseRequestId ?? null,
        issued_by: issuedBy,
        // "One mobile and one desktop" needs two seats.
        max_devices: platformMode === "split" ? 2 : (maxDevices ?? 2),
        platform_mode: platformMode ?? "any",
      })
      .select(LICENCE_COLUMNS)
      .single();
    if (data) {
      await admin.from("account_devices").delete().eq("user_id", userId);
      return { licence: toLicence(data), created: true };
    }
    // 23505: a code collision (retry) or a licence issued at the same moment (return it).
    if (error?.code !== "23505") {
      console.error("[licences] issue:", error?.message);
      return null;
    }
    let racedQuery = admin.from("licences").select(LICENCE_COLUMNS).eq("user_id", userId).neq("status", "replaced");
    racedQuery = productId ? racedQuery.eq("product_id", productId) : racedQuery.is("product_id", null);
    const { data: raced } = await racedQuery.order("issued_at", { ascending: false }).limit(1).maybeSingle();
    if (raced) return { licence: toLicence(raced), created: false };
  }
  return null;
}

/**
 * Burns the account's current licence and issues a new one with the old one's details
 * (holder, device limit, purchase link, activation date). With `keepDevices` the registered
 * devices stay active; without it they are freed. Atomic in the database (admin_replace_licence).
 * Returns null when the account has no current licence or the change failed.
 */
export async function replaceLicence(
  admin: SupabaseClient,
  { userId, issuedBy, keepDevices }: { userId: string; issuedBy: string; keepDevices: boolean },
): Promise<{ licence: Licence; previousCode: string } | null> {
  const { data: old } = await admin.from("licences").select("code").eq("user_id", userId).neq("status", "replaced").maybeSingle();
  if (!old) return null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: newId, error } = await admin.rpc("admin_replace_licence", {
      p_user: userId,
      p_new_code: generateLicenceCode(),
      p_admin: issuedBy,
      p_keep_devices: keepDevices,
    });
    if (typeof newId === "string") {
      const { data } = await admin.from("licences").select(LICENCE_COLUMNS).eq("id", newId).single();
      return data ? { licence: toLicence(data), previousCode: (old as { code: string }).code } : null;
    }
    if (error?.code !== "23505") {
      if (error) console.error("[licences] replace:", error.message);
      return null;
    }
  }
  return null;
}

/** Licences that were burned for this account, newest first (shown in the user panel as history). */
export async function getLicenceHistory(admin: SupabaseClient, userId: string): Promise<{ code: string; issuedAt: string; replacedAt: string | null }[]> {
  const { data } = await admin
    .from("licences")
    .select("code, issued_at, replaced_at")
    .eq("user_id", userId)
    .eq("status", "replaced")
    .order("replaced_at", { ascending: false });
  return ((data ?? []) as { code: string; issued_at: string; replaced_at: string | null }[]).map((l) => ({ code: l.code, issuedAt: l.issued_at, replacedAt: l.replaced_at }));
}

export type AdminLicence = Licence & { email: string; devices: { label: string | null; platform: DevicePlatform | null; lastSeenAt: string }[] };

/** Newest licences for /admin/devices (service role), optionally filtered by email, code or holder name. */
export async function getLicencesForAdmin(admin: SupabaseClient, query = "", limit = 50): Promise<AdminLicence[]> {
  let request = admin.from("licences").select(LICENCE_COLUMNS).neq("status", "replaced").order("issued_at", { ascending: false }).limit(limit);
  const q = query.trim();
  if (q.includes("@")) {
    const { data: userId } = await admin.rpc("user_id_by_email", { p_email: q });
    if (!userId) return [];
    request = request.eq("user_id", userId);
  } else if (q) {
    const safe = q.replace(/[%_,()]/g, "");
    request = request.or(`code.ilike.%${safe}%,holder_name.ilike.%${safe}%`);
  }
  const { data, error } = await request;
  if (error) throw new Error(`licences: ${error.message}`);
  const licences = (data ?? []).map(toLicence);
  if (licences.length === 0) return [];

  const ids = licences.map((l) => l.user_id);
  const [{ data: seats }, users] = await Promise.all([
    admin.from("account_devices").select("user_id, user_agent, platform, last_seen_at").in("user_id", ids).is("removed_at", null),
    Promise.all(ids.map((id) => admin.auth.admin.getUserById(id).then(({ data }) => [id, data.user?.email ?? ""] as const))),
  ]);
  const devices = new Map<string, AdminLicence["devices"]>();
  for (const s of (seats ?? []) as { user_id: string; user_agent: string | null; platform: string | null; last_seen_at: string }[]) {
    devices.set(s.user_id, [...(devices.get(s.user_id) ?? []), { label: s.user_agent, platform: asDevicePlatform(s.platform), lastSeenAt: s.last_seen_at }]);
  }
  const emails = new Map(users);
  return licences.map((l) => ({ ...l, email: emails.get(l.user_id) ?? "", devices: devices.get(l.user_id) ?? [] }));
}
