import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { catalogueClient } from "@/lib/preview";
import samples from "./sample-products.json";
import type { Product } from "./types";
import { withAutomaticDiscounts } from "@/lib/discounts/catalog";

/**
 * Catalog source:
 * - Supabase connected → public.products (seed sample rows with supabase/seed/sample_products.sql).
 * - Not connected      → the bundled sample catalog, so the Bookstore can be reviewed offline.
 */
const SAMPLE_CATALOG: Product[] = (samples as Omit<Product, "id" | "currency" | "cover_image_url" | "is_sample">[]).map(
  (p) => ({ ...p, id: p.slug, currency: "IRT", cover_image_url: null, is_sample: true, is_preview: false }) as Product,
);

/** Memoized per request: a page and its generateMetadata both read the catalogue. */
/**
 * Public products include Coming Soon items so the store can show their card and details.
 * They remain unpurchasable through `isPurchasable`; only Preview items stay admin-only.
 */
export const getProducts = cache(async function getProducts(includeHidden: boolean = false): Promise<Product[]> {
  if (!isSupabaseConfigured) return SAMPLE_CATALOG;
  const supabase = await catalogueClient(includeHidden);
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[bookstore] failed to load products:", error.message);
    return [];
  }
  const rows = (data ?? []) as Product[];
  const courseProductIds = rows.filter((p) => p.category === "course").map((p) => p.id);
  const { data: linkedCourses, error: courseError } = courseProductIds.length
    ? await supabase.from("courses").select("product_id,is_available").in("product_id", courseProductIds)
    : { data: [], error: null };
  if (courseError) console.error("[bookstore] course links:", courseError.message);
  const publicCourses = new Set((linkedCourses ?? []).filter((c) => c.is_available).map((c) => c.product_id));
  const visible = rows.filter((p) => {
    if (p.category === "course" && (courseError || !publicCourses.has(p.id))) return includeHidden && p.is_preview;
    return p.is_available || p.is_coming_soon || (includeHidden && p.is_preview);
  }).map((p) => p.category === "course" && !publicCourses.has(p.id) ? { ...p, is_available: false } : p);
  visible.sort((a, b) => Number(b.is_featured && (b.is_available || b.is_coming_soon)) - Number(a.is_featured && (a.is_available || a.is_coming_soon)));
  return withAutomaticDiscounts(visible);
});

export async function getProductBySlug(slug: string, includeHidden: boolean = false) {
  const products = await getProducts(includeHidden);
  return products.find((p) => p.slug === slug) ?? null;
}
