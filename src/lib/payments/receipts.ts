import "server-only";
import { getCurrentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type Receipt = {
  id: string;
  title: string;
  category: "assistant" | "course" | "product";
  amountToman: number;
  gateway: string;
  reference: string | null;
  paidAt: string;
  licenceCode: string | null;
};

const columns = "id,product_id,amount_toman,gateway,ref_id,paid_at,created_at,metadata";
type PaymentRow = { id: string; product_id: string | null; amount_toman: number | string; gateway: string; ref_id: string | null; paid_at: string | null; created_at: string; metadata: { kind?: string; plan_name?: string; category?: string } | null };

async function mapReceipts(rows: PaymentRow[]): Promise<Receipt[]> {
  const store = supabaseAdmin();
  if (!store) return [];
  const productIds = [...new Set(rows.map((row) => row.product_id).filter((id): id is string => !!id))];
  const { data: products, error } = productIds.length
    ? await store.from("products").select("id,title,category").in("id", productIds)
    : { data: [], error: null };
  if (error) console.error("[receipts] products:", error.message);
  const names = new Map((products ?? []).map((p) => [p.id as string, { title: p.title as string, category: p.category as string }]));
  const orderIds = rows.map((row) => row.id);
  const { data: licences } = orderIds.length
    ? await store.from("licences").select("payment_order_id,code,status").in("payment_order_id", orderIds).eq("status", "active")
    : { data: [] as { payment_order_id: string; code: string; status: string }[] };
  const licenceByOrder = new Map((licences ?? []).map((licence) => [licence.payment_order_id as string, licence.code as string]));
  return rows.map((row) => {
    const product = row.product_id ? names.get(row.product_id) : null;
    const assistant = row.metadata?.kind === "mini_plus";
    return {
      id: row.id,
      title: assistant ? String(row.metadata?.plan_name || "اشتراک دستیار اختصاصی KoreaFarsi") : product?.title || (row.metadata?.category === "course" ? "دورهٔ آموزشی KoreaFarsi" : "محصول KoreaFarsi"),
      category: assistant ? "assistant" : product?.category === "course" || row.metadata?.category === "course" ? "course" : "product",
      amountToman: Number(row.amount_toman),
      gateway: row.gateway,
      reference: row.ref_id,
      paidAt: row.paid_at || row.created_at,
      licenceCode: row.metadata?.category === "course" ? licenceByOrder.get(row.id) ?? null : null,
    };
  });
}

export async function getMyReceipts(limit = 30): Promise<Receipt[]> {
  const user = await getCurrentUser();
  const store = supabaseAdmin();
  if (!user || !store) return [];
  const { data, error } = await store.from("payment_orders").select(columns).eq("user_id", user.id).eq("status", "paid").order("paid_at", { ascending: false }).limit(limit);
  if (error) { console.error("[receipts] list:", error.message); return []; }
  return mapReceipts((data ?? []) as PaymentRow[]);
}

export async function getMyReceipt(id: string): Promise<Receipt | null> {
  const user = await getCurrentUser();
  const store = supabaseAdmin();
  if (!user || !store || !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/.test(id)) return null;
  const { data, error } = await store.from("payment_orders").select(columns).eq("id", id).eq("user_id", user.id).eq("status", "paid").maybeSingle();
  if (error) { console.error("[receipts] detail:", error.message); return null; }
  if (!data) return null;
  return (await mapReceipts([data as PaymentRow]))[0] ?? null;
}
