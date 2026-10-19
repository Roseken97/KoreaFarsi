import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { generateLicenceCode } from "./code";

export type Licence = {
  id: string;
  user_id: string;
  code: string;
  holder_name: string;
  status: "active" | "revoked";
  issued_at: string;
  activated_at: string | null;
};

const LICENCE_COLUMNS = "id, user_id, code, holder_name, status, issued_at, activated_at";

/** The signed-in user's licence, or null (no licence yet, or Supabase not configured). */
export async function getMyLicence(): Promise<Licence | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("licences").select(LICENCE_COLUMNS).maybeSingle();
  return (data as Licence | null) ?? null;
}

/**
 * Issues a licence to an account (service role), or returns the one it already has.
 * A new licence clears the account's earlier device seats, so its first device
 * activates with the code like every later one.
 */
export async function issueLicence(
  admin: SupabaseClient,
  { userId, holderName, purchaseRequestId, issuedBy }: { userId: string; holderName: string; purchaseRequestId?: string | null; issuedBy: string },
): Promise<{ licence: Licence; created: boolean } | null> {
  const { data: existing } = await admin.from("licences").select(LICENCE_COLUMNS).eq("user_id", userId).maybeSingle();
  if (existing) return { licence: existing as Licence, created: false };

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await admin
      .from("licences")
      .insert({
        user_id: userId,
        code: generateLicenceCode(),
        holder_name: holderName.trim().slice(0, 120) || "-",
        purchase_request_id: purchaseRequestId ?? null,
        issued_by: issuedBy,
      })
      .select(LICENCE_COLUMNS)
      .single();
    if (data) {
      await admin.from("account_devices").delete().eq("user_id", userId);
      return { licence: data as Licence, created: true };
    }
    // 23505: a code collision (retry) or a licence issued at the same moment (return it).
    if (error?.code !== "23505") {
      console.error("[licences] issue:", error?.message);
      return null;
    }
    const { data: raced } = await admin.from("licences").select(LICENCE_COLUMNS).eq("user_id", userId).maybeSingle();
    if (raced) return { licence: raced as Licence, created: false };
  }
  return null;
}

export type AdminLicence = Licence & { email: string; device: { label: string | null; lastSeenAt: string } | null };

/** Newest licences for /admin/devices (service role), optionally filtered by email, code or holder name. */
export async function getLicencesForAdmin(admin: SupabaseClient, query = "", limit = 50): Promise<AdminLicence[]> {
  let request = admin.from("licences").select(LICENCE_COLUMNS).order("issued_at", { ascending: false }).limit(limit);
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
  const licences = (data ?? []) as Licence[];
  if (licences.length === 0) return [];

  const ids = licences.map((l) => l.user_id);
  const [{ data: seats }, users] = await Promise.all([
    admin.from("account_devices").select("user_id, user_agent, last_seen_at").in("user_id", ids).is("removed_at", null),
    Promise.all(ids.map((id) => admin.auth.admin.getUserById(id).then(({ data }) => [id, data.user?.email ?? ""] as const))),
  ]);
  const devices = new Map(((seats ?? []) as { user_id: string; user_agent: string | null; last_seen_at: string }[]).map((s) => [s.user_id, s]));
  const emails = new Map(users);
  return licences.map((l) => {
    const seat = devices.get(l.user_id);
    return { ...l, email: emails.get(l.user_id) ?? "", device: seat ? { label: seat.user_agent, lastSeenAt: seat.last_seen_at } : null };
  });
}
