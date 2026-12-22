"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type FeedbackCategory = "suggestion" | "praise" | "issue" | "other";
type SaveResult = { ok: true } | { ok: false; error: "login" | "invalid" | "not_purchased" | "unavailable" };

async function reviewer(userId: string) {
  const admin = supabaseAdmin();
  if (!admin) return { name: null, avatarKey: null };
  const { data } = await admin.from("profiles").select("name, avatar_key").eq("id", userId).maybeSingle();
  return { name: data?.name ?? null, avatarKey: data?.avatar_key ?? null };
}

export async function submitSiteFeedback(rating: number, category: FeedbackCategory, body: string): Promise<SaveResult> {
  const user = await getCurrentUser();
  const admin = supabaseAdmin();
  const text = body.trim().slice(0, 2000);
  if (!user) return { ok: false, error: "login" };
  if (!admin) return { ok: false, error: "unavailable" };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || text.length < 3 || !["suggestion", "praise", "issue", "other"].includes(category)) return { ok: false, error: "invalid" };
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin.from("site_feedback").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if ((count ?? 0) >= 5) return { ok: false, error: "unavailable" };
  const profile = await reviewer(user.id);
  const { error } = await admin.from("site_feedback").insert({ user_id: user.id, reviewer_name: profile.name, reviewer_avatar_key: profile.avatarKey, rating, category, body: text });
  return error ? { ok: false, error: "unavailable" } : { ok: true };
}

export async function submitProductReview(productId: string, slug: string, rating: number, body: string): Promise<SaveResult> {
  const user = await getCurrentUser();
  const admin = supabaseAdmin();
  const text = body.trim().slice(0, 2000);
  if (!user) return { ok: false, error: "login" };
  if (!admin) return { ok: false, error: "unavailable" };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || text.length < 3) return { ok: false, error: "invalid" };
  const { data: product } = await admin.from("products").select("id").eq("id", productId).eq("slug", slug).maybeSingle();
  if (!product) return { ok: false, error: "invalid" };

  const [paid, completed] = await Promise.all([
    admin.from("payment_orders").select("id").eq("user_id", user.id).eq("product_id", productId).eq("status", "paid").limit(1),
    admin.from("purchase_requests").select("items").eq("user_id", user.id).eq("status", "done").limit(100),
  ]);
  const manualPurchase = (completed.data ?? []).some((order) => Array.isArray(order.items) && order.items.some((item) => item && typeof item === "object" && "slug" in item && item.slug === slug));
  if (!paid.data?.length && !manualPurchase) return { ok: false, error: "not_purchased" };
  const profile = await reviewer(user.id);
  const { error } = await admin.from("product_reviews").upsert({ product_id: productId, user_id: user.id, reviewer_name: profile.name, reviewer_avatar_key: profile.avatarKey, rating, body: text }, { onConflict: "product_id,user_id" });
  if (!error) revalidatePath(`/shop/${slug}`);
  return error ? { ok: false, error: "unavailable" } : { ok: true };
}
