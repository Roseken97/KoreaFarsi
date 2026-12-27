"use server";
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";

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

export async function updateMiniPlusPlan(input: { id: string; price: number; conversation: number; writing53: number; writing54: number }) {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  const values = [input.price, input.conversation, input.writing53, input.writing54];
  if (!input.id || values.some((n) => !Number.isSafeInteger(n) || n < 0) || input.price === 0) return { ok: false, error: "invalid" };
  const { error } = await store.from("ai_credit_plans").update({ price: input.price, conversation_quota: input.conversation, writing_53_quota: input.writing53, writing_54_quota: input.writing54, updated_at: new Date().toISOString() }).eq("id", input.id).in("public_code", ["mini-starter", "mini-plus", "mini-pro"]);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/ai-credits"); revalidatePath("/ai-hub/plans");
  return { ok: true };
}

export async function setMiniPlanPublished(id: string, published: boolean) {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  if (!id || typeof published !== "boolean") return { ok: false, error: "invalid" };
  const { data, error } = await store.from("ai_credit_plans")
    .update({ published, updated_at: new Date().toISOString() })
    .eq("id", id)
    .in("public_code", ["mini-starter", "mini-plus", "mini-pro"])
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (data?.length !== 1) return { ok: false, error: "پلن پیدا نشد." };
  revalidatePath("/admin/ai-credits");
  revalidatePath("/ai-hub/plans");
  revalidatePath("/ai-hub");
  return { ok: true };
}

export async function publishMiniPlusPlans() {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  const { data, error } = await store.from("ai_credit_plans").update({ active: true, published: true, updated_at: new Date().toISOString() }).in("public_code", ["mini-starter", "mini-plus", "mini-pro"]).select("id");
  if (error) return { ok: false, error: error.message };
  if ((data?.length ?? 0) !== 3) return { ok: false, error: "هر سه پلن مینی پلاس باید در دیتابیس باشند." };
  revalidatePath("/admin/ai-credits"); revalidatePath("/ai-hub/plans"); revalidatePath("/ai-hub");
  return { ok: true };
}

export async function requestManualMiniPlanPurchase(planCode: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "برای ثبت درخواست اول وارد حسابت شو." };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "سرویس ثبت درخواست فعلاً در دسترس نیست." };
  const { data: plan, error: planError } = await store.from("ai_credit_plans").select("id,public_code,name,price,duration_days,active,published,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota").eq("public_code", planCode).eq("active", true).eq("published", true).maybeSingle();
  if (planError || !plan) return { ok: false, error: "این پلن فعلاً برای خرید در دسترس نیست." };
  const { data, error } = await store.from("ai_manual_mini_plan_requests").insert({ user_id: user.id, plan_id: plan.id, plan_code: plan.public_code, plan_name: plan.name, price_toman: plan.price, duration_days: plan.duration_days, public_chat_quota: plan.public_chat_quota, conversation_quota: plan.conversation_quota, writing_53_quota: plan.writing_53_quota, writing_54_quota: plan.writing_54_quota }).select("id").single();
  if (error?.code === "23505") return { ok: true, duplicate: true };
  if (error || !data) return { ok: false, error: "درخواست ثبت نشد؛ لطفاً دوباره امتحان کن." };
  revalidatePath("/admin/ai-credits"); revalidatePath("/ai-hub/plans");
  return { ok: true, duplicate: false };
}

export async function reviewManualMiniPlanRequest(requestId: string, decision: "approve" | "reject") {
  const adminUser = await getAdminUser();
  if (!adminUser) return { ok: false, error: "دسترسی ندارید." };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "سرویس دیتابیس در دسترس نیست." };
  if (decision === "approve") {
    const { error } = await store.rpc("approve_manual_mini_plan_request", { p_request_id: requestId, p_admin_id: adminUser.id });
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await store.from("ai_manual_mini_plan_requests").update({ status: "rejected", reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id }).eq("id", requestId).eq("status", "pending");
    if (error) return { ok: false, error: error.message };
  }
  revalidatePath("/admin/ai-credits"); revalidatePath("/ai-hub/plans");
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
