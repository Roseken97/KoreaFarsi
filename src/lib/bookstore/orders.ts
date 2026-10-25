import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";

export type MyOrder = {
  id: string;
  items: { title?: string; format?: string; quantity?: number }[];
  total: number;
  status: "new" | "contacted" | "done" | "cancelled";
  createdAt: string;
};

/**
 * The signed-in user's purchase requests, newest first. purchase_requests has no read policy (buyers' contact
 * details stay out of the public API), so this reads through the service role, filtered to the current user.
 */
export async function getMyOrders(limit = 30): Promise<MyOrder[]> {
  const [user, store] = [await getCurrentUser(), supabaseAdmin()];
  if (!user || !store) return [];
  const { data, error } = await store
    .from("purchase_requests")
    .select("id, items, total, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[orders] mine:", error.message);
    return [];
  }
  return ((data ?? []) as { id: string; items: MyOrder["items"]; total: number; status: MyOrder["status"]; created_at: string }[]).map((o) => ({
    id: o.id,
    items: Array.isArray(o.items) ? o.items : [],
    total: o.total,
    status: o.status,
    createdAt: o.created_at,
  }));
}
