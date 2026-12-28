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
  isTest?: boolean;
  licenceOutcome?: string;
  accessGranted?: boolean;
};

const columns = "id,user_id,product_id,amount_toman,gateway,ref_id,paid_at,created_at,metadata";
type PaymentRow = { id: string; user_id: string; product_id: string | null; amount_toman: number | string; gateway: string; ref_id: string | null; paid_at: string | null; created_at: string; metadata: { kind?: string; plan_name?: string; category?: string } | null };

async function mapReceipts(rows: PaymentRow[]): Promise<Receipt[]> {
  const store = supabaseAdmin();
  if (!store) return [];
  const productIds = [...new Set(rows.map((row) => row.product_id).filter((id): id is string => !!id))];
  const { data: products, error } = productIds.length
    ? await store.from("products").select("id,title,category").in("id", productIds)
    : { data: [], error: null };
  if (error) console.error("[receipts] products:", error.message);
  const names = new Map((products ?? []).map((p) => [p.id as string, { title: p.title as string, category: p.category as string }]));
  const userIds = [...new Set(rows.map((row) => row.user_id))];
  const { data: licences, error: licenceError } = userIds.length
    ? await store.from("licences").select("user_id,code").in("user_id", userIds).eq("status", "active")
    : { data: [], error: null };
  if (licenceError) console.error("[receipts] licences:", licenceError.message);
  const activeCodes = new Map((licences ?? []).map((licence) => [licence.user_id as string, licence.code as string]));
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
      licenceCode: assistant ? null : activeCodes.get(row.user_id) ?? null,
    };
  });
}

export async function getMyReceipts(limit = 30): Promise<Receipt[]> {
  const user = await getCurrentUser();
  const store = supabaseAdmin();
  if (!user || !store) return [];
  const { data, error } = await store.from("payment_orders").select(columns).eq("user_id", user.id).eq("status", "paid").order("paid_at", { ascending: false }).limit(limit);
  if (error) { console.error("[receipts] list:", error.message); return []; }
  const paid = await mapReceipts((data ?? []) as PaymentRow[]);
  const { data: tests, error: testError } = await store.from("admin_test_receipts")
    .select("id,title,category,amount_toman,created_at,licence_code,licence_outcome,access_granted").eq("user_id", user.id)
    .order("created_at", { ascending: false }).limit(limit);
  if (testError) console.error("[receipts] test list:", testError.message);
  const simulated = (tests ?? []).map((row) => ({
    id: row.id, title: row.title,
    category: (row.category === "course" ? "course" : "product") as Receipt["category"],
    amountToman: Number(row.amount_toman), gateway: "simulation",
    reference: null, paidAt: row.created_at, licenceCode: row.licence_code, isTest: true,
    licenceOutcome: row.licence_outcome, accessGranted: row.access_granted,
  }));
  return [...paid, ...simulated].sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()).slice(0, limit);
}

export async function getMyReceipt(id: string): Promise<Receipt | null> {
  const user = await getCurrentUser();
  const store = supabaseAdmin();
  if (!user || !store || !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/.test(id)) return null;
  const { data, error } = await store.from("payment_orders").select(columns).eq("id", id).eq("user_id", user.id).eq("status", "paid").maybeSingle();
  if (error) { console.error("[receipts] detail:", error.message); return null; }
  if (data) return (await mapReceipts([data as PaymentRow]))[0] ?? null;
  const { data: test, error: testError } = await store.from("admin_test_receipts")
    .select("id,title,category,amount_toman,created_at,licence_code,licence_outcome,access_granted").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (testError || !test) return null;
  return { id: test.id, title: test.title,
    category: test.category === "course" ? "course" : "product",
    amountToman: Number(test.amount_toman), gateway: "simulation",
    reference: null, paidAt: test.created_at, licenceCode: test.licence_code, isTest: true,
    licenceOutcome: test.licence_outcome, accessGranted: test.access_granted };
}
