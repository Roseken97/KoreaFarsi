import { getCurrentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type PublicProductReview = { id: string; reviewer_name: string | null; reviewer_avatar_key: string | null; rating: number; body: string; created_at: string };

export async function getProductReviews(productId: string, slug: string) {
  const [user, admin] = await Promise.all([getCurrentUser(), Promise.resolve(supabaseAdmin())]);
  if (!admin) return { reviews: [] as PublicProductReview[], canReview: false, own: null as PublicProductReview | null };
  const { data } = await admin.from("product_reviews").select("id, reviewer_name, reviewer_avatar_key, rating, body, created_at, user_id").eq("product_id", productId).order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as (PublicProductReview & { user_id: string })[];
  if (!user) return { reviews: rows, canReview: false, own: null };
  const [paid, completed] = await Promise.all([
    admin.from("payment_orders").select("id").eq("user_id", user.id).eq("product_id", productId).eq("status", "paid").limit(1),
    admin.from("purchase_requests").select("items").eq("user_id", user.id).eq("status", "done").limit(100),
  ]);
  const manualPurchase = (completed.data ?? []).some((order) => Array.isArray(order.items) && order.items.some((item) => item && typeof item === "object" && "slug" in item && item.slug === slug));
  return { reviews: rows, canReview: Boolean(paid.data?.length || manualPurchase), own: rows.find((r) => r.user_id === user.id) ?? null };
}

export async function getPrivateFeedback() {
  const admin = supabaseAdmin();
  if (!admin) return [];
  const { data } = await admin.from("site_feedback").select("id, reviewer_name, rating, category, body, created_at").order("created_at", { ascending: false }).limit(300);
  return data ?? [];
}
