import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEVICE_REPLACEMENTS } from "./limits";

/** Thresholds over the last 30 days that mark an account as possibly shared. */
export const SHARING_FLAGS = {
  manyDevices: 3, // new devices registered
  frequentSwitching: 10, // moves between registered devices
  oftenKicked: 5, // sessions signed out because another device signed in
} as const;

export type FlagReason = keyof typeof SHARING_FLAGS | "limitReached";

export type SuspectAccount = {
  userId: string;
  email: string;
  seats: number;
  newDevices: number;
  switches: number;
  kicked: number;
  ips: string[];
  lastActive: string;
  reasons: FlagReason[];
  score: number;
};

type EventRow = { user_id: string; kind: string; ip: string | null; created_at: string };

/** Reads device_events (service role) and returns the accounts that trip a sharing flag, most suspicious first. */
export async function getSuspectAccounts(admin: SupabaseClient, limit = 50): Promise<SuspectAccount[]> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: events, error } = await admin
    .from("device_events")
    .select("user_id, kind, ip, created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(20000);
  if (error) throw new Error(`device_events: ${error.message}`);

  const byUser = new Map<string, { registered: number; removed: number; switches: number; kicked: number; ips: Set<string>; last: string; resetAt: string }>();
  for (const e of (events ?? []) as EventRow[]) {
    const u = byUser.get(e.user_id) ?? { registered: 0, removed: 0, switches: 0, kicked: 0, ips: new Set<string>(), last: e.created_at, resetAt: "" };
    if (e.kind === "registered") u.registered++;
    else if (e.kind === "switch") u.switches++;
    else if (e.kind === "superseded") u.kicked++;
    else if (e.kind === "reset" && !u.resetAt) u.resetAt = e.created_at;
    // Events come newest first, so removals after the latest reset are the ones still counted.
    else if (e.kind === "removed" && !u.resetAt) u.removed++;
    if (e.ip) u.ips.add(e.ip);
    byUser.set(e.user_id, u);
  }

  const flagged = [...byUser.entries()]
    .map(([userId, u]) => {
      const reasons: FlagReason[] = [];
      if (u.registered >= SHARING_FLAGS.manyDevices) reasons.push("manyDevices");
      if (u.switches >= SHARING_FLAGS.frequentSwitching) reasons.push("frequentSwitching");
      if (u.kicked >= SHARING_FLAGS.oftenKicked) reasons.push("oftenKicked");
      if (u.removed >= DEVICE_REPLACEMENTS) reasons.push("limitReached");
      return { userId, u, reasons, score: u.registered * 3 + u.kicked * 2 + u.switches };
    })
    .filter((a) => a.reasons.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  if (flagged.length === 0) return [];

  const ids = flagged.map((a) => a.userId);
  const [{ data: seats }, users] = await Promise.all([
    admin.from("account_devices").select("user_id").in("user_id", ids).is("removed_at", null),
    Promise.all(ids.map((id) => admin.auth.admin.getUserById(id).then(({ data }) => [id, data.user?.email ?? ""] as const))),
  ]);
  const seatCount = new Map<string, number>();
  for (const s of (seats ?? []) as { user_id: string }[]) seatCount.set(s.user_id, (seatCount.get(s.user_id) ?? 0) + 1);
  const emails = new Map(users);

  return flagged.map(({ userId, u, reasons, score }) => ({
    userId,
    email: emails.get(userId) ?? "",
    seats: seatCount.get(userId) ?? 0,
    newDevices: u.registered,
    switches: u.switches,
    kicked: u.kicked,
    ips: [...u.ips].slice(0, 6),
    lastActive: u.last,
    reasons,
    score,
  }));
}
