import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Product, Format } from "@/lib/bookstore/types";

type Campaign = { id: string; scope: string; discount_percent: number | null; discount_toman: number | null; starts_at: string | null; ends_at: string | null; target_product_ids: string[]; target_course_ids: string[] };
const discountFor = (p: number, d: Campaign) => Math.min(p - 1, d.discount_percent !== null ? Math.floor(p * d.discount_percent / 100) : Number(d.discount_toman || 0));

export async function withAutomaticDiscounts(products: Product[]): Promise<Product[]> {
  const store = supabaseAdmin();
  if (!store || !products.length) return products;
  const now = new Date();
  const [{ data: rows, error }, { data: courses }] = await Promise.all([
    store.from("store_coupons").select("id,scope,discount_percent,discount_toman,starts_at,ends_at,target_product_ids,target_course_ids")
      .eq("active", true).eq("discount_mode", "automatic"),
    store.from("courses").select("id,product_id,is_available").not("product_id", "is", null),
  ]);
  if (error) return products;
  const courseByProduct = new Map((courses ?? []).filter((c) => c.is_available).map((c) => [c.product_id as string, c.id as string]));
  const campaigns = (rows ?? []).filter((d) => (!d.starts_at || new Date(d.starts_at) <= now) && (!d.ends_at || new Date(d.ends_at) > now)) as Campaign[];
  return products.map((p) => {
    const courseId = courseByProduct.get(p.id);
    const matches = campaigns.filter((d) =>
      d.scope === "all" ||
      (d.scope === "courses" && p.category === "course" && courseId) ||
      (d.scope === "products" && p.category !== "course") ||
      (d.scope === "selected" && (d.target_product_ids?.includes(p.id) || (courseId && d.target_course_ids?.includes(courseId)))));
    if (!matches.length) return p;
    const best = matches.reduce((a,b) => discountFor(p.price,b) > discountFor(p.price,a) ? b : a);
    const amount = discountFor(p.price, best);
    if (amount <= 0) return p;
    const formats = p.format || [];
    const prices = { ...p.prices };
    const compare = { ...p.compare_at_prices, base: p.compare_at_prices.base || p.price };
    for (const format of formats as Format[]) {
      const current = p.prices[format] ?? p.price;
      prices[format] = current - Math.max(0, discountFor(current, best));
      compare[format] = p.compare_at_prices[format] || current;
    }
    return { ...p, price: p.price - amount, prices, compare_at_prices: compare };
  });
}
