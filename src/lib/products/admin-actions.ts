"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { hasServiceRole, supabaseAdmin } from "@/lib/supabase/admin";
import { writeWithOptionalColumn } from "@/lib/supabase/missing-column";
import type { Category, Collection, Format, Product } from "@/lib/bookstore/types";

export type AdminResult = { ok: true } | { ok: false; error: "forbidden" | "slug" | "title" | "video" | "price" | "course_link" | "generic" };
export type UploadTicketResult =
  | { ok: true; path: string; token: string; bucket: "covers" | "library" }
  | { ok: false; error: "forbidden" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}

/** Full catalog (including unavailable/coming-soon rows) for the admin table. */
export async function listProductsAdmin(): Promise<Product[]> {
  const store = await guard();
  if (!store) return [];
  const { data, error } = await store.from("products").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) {
    console.error("[admin/products] list:", error.message);
    return [];
  }
  return (data ?? []) as Product[];
}

/**
 * A signed, one-time upload slot in Storage. The browser uploads the file
 * bytes straight to Supabase with this token (bypassing the Next.js server),
 * so large video files never hit a server-action body-size limit.
 */
export async function createUploadTicket(kind: "cover" | "digital", slug: string, fileName: string): Promise<UploadTicketResult> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  if (!hasServiceRole()) return { ok: false, error: "generic" };
  const admin = supabaseAdmin()!;

  const bucket = kind === "cover" ? "covers" : "library";
  const safeName = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const path = `${slug}/${Date.now()}-${safeName}`;

  const { data, error } = await admin.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[admin/products] upload ticket:", error?.message);
    return { ok: false, error: "generic" };
  }
  return { ok: true, path: data.path, token: data.token, bucket };
}

export type ProductInput = {
  id: string | null;
  slug: string;
  title: string;
  title_en: string;
  description: string;
  description_en: string;
  category: Category;
  collection: Collection | "";
  level: string;
  price: number;
  currency: string;
  format: Format[];
  prices: Partial<Record<Format, number>>;
  compare_at_prices: Partial<Record<Format | "base", number>>;
  bundle_items: string[];
  cover_image_url: string | null;
  cover_video_url: string | null;
  digital_file_path: string | null;
  is_available: boolean;
  is_preview: boolean;
  is_coming_soon: boolean;
  is_featured: boolean;
  sort_order: number;
};

export async function saveProduct(input: ProductInput): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };

  const slug = input.slug.trim().toLowerCase().replace(/\s+/g, "-");
  const title = input.title.trim();
  if (!slug) return { ok: false, error: "slug" };
  if (!title) return { ok: false, error: "title" };
  if (!Number.isSafeInteger(input.price) || input.price < 0 || (input.compare_at_prices.base != null && (!Number.isSafeInteger(input.compare_at_prices.base) || input.compare_at_prices.base <= input.price))) return { ok: false, error: "price" };

  let linkedCourseId: string | null = null;
  if (input.id) {
    const { data: linked } = await store.from("courses").select("id").eq("product_id", input.id).maybeSingle();
    linkedCourseId = linked?.id ?? null;
  }
  if (linkedCourseId && input.category !== "course") return { ok: false, error: "course_link" };
  if (input.category === "course" && (input.is_available || input.is_coming_soon) && !linkedCourseId) return { ok: false, error: "course_link" };
  const courseStatus = input.is_available ? "available" : input.is_coming_soon ? "coming_soon" : input.is_preview ? "preview" : "hidden";
  if (input.category === "course" && courseStatus === "available" && input.price < 1) return { ok: false, error: "price" };

  const row = {
    slug,
    title,
    title_en: input.title_en.trim() || null,
    description: input.description.trim() || null,
    description_en: input.description_en.trim() || null,
    category: input.category,
    collection: input.collection || null,
    level: input.level.trim() || null,
    price: input.price,
    currency: input.currency,
    format: input.format,
    prices: input.prices,
    compare_at_prices: input.compare_at_prices,
    bundle_items: input.bundle_items,
    cover_image_url: input.cover_image_url,
    cover_video_url: input.cover_video_url,
    digital_file_path: input.digital_file_path,
    is_available: input.category === "course" ? courseStatus === "available" : input.is_available && !input.is_coming_soon,
    is_preview: input.category === "course" ? courseStatus === "preview" : input.is_preview && !input.is_available,
    is_coming_soon: input.category === "course" ? courseStatus === "coming_soon" : input.is_coming_soon,
    is_featured: input.is_featured,
    sort_order: input.sort_order,
  };

  const { error, needsMigration } = await writeWithOptionalColumn(row, "cover_video_url", (r) => (input.id ? store.from("products").update(r).eq("id", input.id) : store.from("products").insert(r)));
  if (needsMigration) return { ok: false, error: "video" };
  if (error) {
    console.error("[admin/products] save:", error.message);
    return { ok: false, error: error.code === "23505" ? "slug" : "generic" };
  }
  if (linkedCourseId) {
    const { error: courseSyncError } = await store.from("courses").update({
      title, title_en: row.title_en, description: row.description, description_en: row.description_en,
      level: row.level, cover_image_url: row.cover_image_url,
    }).eq("id", linkedCourseId);
    if (courseSyncError) { console.error("[admin/products] course details:", courseSyncError.message); return { ok: false, error: "generic" }; }
    const { error: statusError } = await store.rpc("set_course_catalog_status", {
      p_course_id: linkedCourseId, p_status: courseStatus, p_featured: input.is_featured,
    });
    if (statusError) { console.error("[admin/products] course status:", statusError.message); return { ok: false, error: "generic" }; }
  }
  revalidatePath("/admin/products");
  revalidatePath("/admin/courses");
  revalidatePath("/shop/bookstore");
  revalidatePath("/shop/courses");
  revalidatePath(`/shop/${slug}`);
  revalidatePath(`/shop/checkout/${slug}`);
  revalidatePath("/courses", "layout");
  revalidatePath("/bookstore");
  return { ok: true };
}

/** For the bundle "included items" picker. */
export async function listProductSlugsAdmin(): Promise<{ slug: string; title: string }[]> {
  const store = await guard();
  if (!store) return [];
  const { data } = await store.from("products").select("slug, title").neq("category", "bundle").order("title", { ascending: true });
  return data ?? [];
}

export async function deleteProduct(id: string): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("products").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidatePath("/admin/products");
  revalidatePath("/bookstore");
  return { ok: true };
}

/** Creates a clearly marked receipt simulation without a gateway transaction or entitlement. */
export async function createAdminTestReceipt(productId: string): Promise<{ ok: true; id: string } | Extract<AdminResult, { ok: false }>> {
  const principal = await getAdminUser();
  const store = supabaseAdmin();
  if (!principal || !["superadmin", "admin"].includes(principal.adminRole) || !store) return { ok: false, error: "forbidden" };
  const { data: product, error: productError } = await store.from("products").select("id,title,category,price").eq("id", productId).maybeSingle();
  if (productError || !product) return { ok: false, error: "generic" };
  const { data, error } = await store.rpc("simulate_admin_product_fulfillment", {
    p_user_id: principal.id, p_product_id: product.id,
  });
  if (error || !data) {
    console.error("[admin/products] test receipt:", error?.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath("/account/receipts");
  return { ok: true, id: data as string };
}
