"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Saves the token budget the admin bought. `resetCount` starts counting usage against it from now. */
export async function saveAiBudget(input: { tokens: number; note: string; resetCount: boolean }): Promise<{ ok: boolean; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  const tokens = Math.round(Number(input.tokens));
  if (!Number.isFinite(tokens) || tokens < 0 || tokens > 1e13) return { ok: false, error: "invalid" };
  const now = new Date().toISOString();
  const row: Record<string, unknown> = { id: 1, token_budget: tokens, note: input.note.trim().slice(0, 200) || null, updated_at: now };
  const { data: existing } = await store.from("ai_budget").select("id").eq("id", 1).maybeSingle();
  if (input.resetCount || !existing) row.counted_since = now;
  const { error } = await store.from("ai_budget").upsert(row);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/ai-usage");
  return { ok: true };
}
