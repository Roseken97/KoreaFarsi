import "server-only";
import { cache } from "react";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { LOCK_SECTIONS, type LockKey } from "./sections";

export type LockState = { locked: boolean; message: string | null };
export type Locks = Partial<Record<LockKey, LockState>>;

// Read at most every 15 seconds per server instance; the admin's own change clears it right away.
let memo: { at: number; locks: Locks } | null = null;
export function forgetLocks() {
  memo = null;
}

export const getLocks = cache(async (): Promise<Locks> => {
  if (memo && Date.now() - memo.at < 15_000) return memo.locks;
  const store = supabaseAdmin();
  if (!store) return {};
  const { data, error } = await store.from("app_locks").select("key, locked, message");
  if (error) {
    console.error("[locks] read failed:", error.message);
    return memo?.locks ?? {}; // open by default when the table can't be read
  }
  const locks: Locks = {};
  for (const r of (data ?? []) as { key: LockKey; locked: boolean; message: string | null }[]) locks[r.key] = { locked: r.locked, message: r.message };
  memo = { at: Date.now(), locks };
  return locks;
});

/** The lock that applies to a section: its own, or its parent's (the whole AI Hub). */
export async function lockFor(key: LockKey): Promise<LockState | null> {
  const locks = await getLocks();
  if (locks[key]?.locked) return locks[key]!;
  const parent = LOCK_SECTIONS.find((s) => s.key === key)?.parent;
  if (parent && locks[parent]?.locked) return locks[parent]!;
  return null;
}

/** For a page: null when the visitor may see it (open, or an admin), else the lock to show. */
export async function sectionBlock(key: LockKey): Promise<{ lock: LockState; admin: false } | { lock: LockState; admin: true } | null> {
  const lock = await lockFor(key);
  if (!lock) return null;
  return (await getAdminUser()) ? { lock, admin: true } : { lock, admin: false };
}
