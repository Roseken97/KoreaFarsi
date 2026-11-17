"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { LOCK_SECTIONS, type LockKey } from "./sections";
import { forgetLocks } from "./server";

/** Locks or opens one section for learners, with an optional message shown on the "closed" screen. */
export async function setSectionLock(key: LockKey, locked: boolean, message: string): Promise<{ ok: boolean; error?: string }> {
  const admin = await getAdminUser();
  if (!admin) return { ok: false, error: "forbidden" };
  if (!LOCK_SECTIONS.some((s) => s.key === key)) return { ok: false, error: "invalid" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  const { error } = await store.from("app_locks").upsert({ key, locked, message: message.trim().slice(0, 300) || null, updated_at: new Date().toISOString(), updated_by: admin.id });
  if (error) return { ok: false, error: error.message };
  forgetLocks();
  revalidatePath("/", "layout");
  return { ok: true };
}
