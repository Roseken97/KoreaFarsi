"use server";
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function saveCreditPlan(input: { id?: string; name: string; nameEn?: string; price: number; tokens: number; durationDays: number; active: boolean }) {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  const row = { name: input.name.trim().slice(0, 80), name_en: input.nameEn?.trim().slice(0, 80) || null, price: Math.round(input.price), tokens: Math.round(input.tokens), duration_days: Math.round(input.durationDays), active: input.active };
  if (!row.name || row.price < 0 || row.tokens <= 0 || row.duration_days <= 0) return { ok: false, error: "invalid" };
  const q = input.id ? store.from("ai_credit_plans").update(row).eq("id", input.id) : store.from("ai_credit_plans").insert(row);
  const { error } = await q;
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/ai-credits");
  return { ok: true };
}

export async function grantCreditsToUser(input: { userId: string; tokens: number; days: number; note?: string }) {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const store = supabaseAdmin();
  if (!store || !input.userId || input.tokens <= 0 || input.days <= 0) return { ok: false, error: "invalid" };
  const ends = new Date(Date.now() + Math.round(input.days) * 86400000).toISOString();
  const { error } = await store.from("ai_credit_subscriptions").insert({ user_id: input.userId, plan_name: input.note?.trim().slice(0, 80) || "شارژ دستی", granted_tokens: Math.round(input.tokens), ends_at: ends, source: "admin", status: "active" });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/admin/users/${input.userId}`);
  return { ok: true };
}
