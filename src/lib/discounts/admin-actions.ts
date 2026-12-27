"use server";
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type DiscountMode = "automatic" | "coupon";
export type DiscountScope = "all" | "products" | "courses" | "selected";
export type DiscountRow = {
  id: string; title: string; code: string; discount_mode: DiscountMode; scope: DiscountScope | "mini";
  discount_percent: number | null; discount_toman: number | null; active: boolean;
  starts_at: string | null; ends_at: string | null; max_redemptions: number | null;
  redemption_count: number; target_product_ids: string[]; target_course_ids: string[];
};
export type DiscountTarget = { id: string; title: string; available: boolean; preview: boolean };
export type DiscountTargets = { courses: DiscountTarget[]; products: DiscountTarget[] };
export type DiscountInput = {
  id: string | null; mode: DiscountMode; title: string; code: string; scope: DiscountScope;
  percent: number | null; amount: number | null; active: boolean;
  startsAt: string | null; endsAt: string | null; maxRedemptions: number | null;
  productIds: string[]; courseIds: string[];
};
type Result = { ok: true } | { ok: false; error: string };
async function discountsReady() {
  try {
    const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
    const response = await fetch(`${base}/health`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    return response.ok && (await response.json()).discounts === true;
  } catch { return false; }
}
async function guard() {
  const [user, store] = [await getAdminUser(), supabaseAdmin()];
  return user && store ? store : null;
}
export async function listDiscountsAdmin(): Promise<DiscountRow[]> {
  const store = await guard();
  if (!store) return [];
  const { data, error } = await store.from("store_coupons").select("*").order("created_at", { ascending: false });
  if (error) console.error("[admin/discounts] list:", error.message);
  return (data ?? []) as DiscountRow[];
}
export async function listDiscountTargetsAdmin(): Promise<DiscountTargets> {
  const store = await guard();
  if (!store) return { courses: [], products: [] };
  const [{ data: courses }, { data: products }] = await Promise.all([
    store.from("courses").select("id,title,is_available,is_preview").or("is_available.eq.true,is_preview.eq.true").order("title"),
    store.from("products").select("id,title,is_available,is_preview").neq("category", "course").eq("is_available", true).order("title"),
  ]);
  return {
    courses: (courses ?? []).map((r) => ({ id: r.id, title: r.title, available: r.is_available, preview: r.is_preview })),
    products: (products ?? []).map((r) => ({ id: r.id, title: r.title, available: r.is_available, preview: r.is_preview })),
  };
}
export async function saveDiscount(input: DiscountInput): Promise<Result> {
  const store = await guard();
  if (!store) return { ok: false, error: "دسترسی ادمین لازم است." };
  if (!["automatic","coupon"].includes(input.mode) || !["all","products","courses","selected"].includes(input.scope)) return { ok: false, error: "نوع یا دامنهٔ تخفیف معتبر نیست." };
  if (input.active && !(await discountsReady())) return { ok: false, error: "سرویس پرداخت هنوز از تخفیف‌ها پشتیبانی نمی‌کند؛ فعلاً غیرفعال ذخیره کن." };
  const title = input.title.trim().slice(0,120);
  const code = input.code.trim().toUpperCase();
  if (!title) return { ok: false, error: "نام تخفیف را وارد کن." };
  if (input.mode === "coupon" && !/^[A-Z0-9_-]{3,32}$/.test(code)) return { ok: false, error: "کد کوپن باید ۳ تا ۳۲ نویسهٔ لاتین، عدد، خط تیره یا زیرخط باشد." };
  const percent = input.percent;
  const amount = input.amount;
  if ((percent === null) === (amount === null) ||
    (percent !== null && (!Number.isInteger(percent) || percent < 1 || percent > 100)) ||
    (amount !== null && (!Number.isSafeInteger(amount) || amount < 1))) return { ok: false, error: "درصد یا مبلغ تخفیف معتبر نیست." };
  if (input.maxRedemptions !== null && (!Number.isInteger(input.maxRedemptions) || input.maxRedemptions < 1)) return { ok: false, error: "تعداد مصرف معتبر نیست." };
  if ((input.startsAt && !Number.isFinite(Date.parse(input.startsAt))) || (input.endsAt && !Number.isFinite(Date.parse(input.endsAt)))) return { ok: false, error: "تاریخ معتبر نیست." };
  const startsAt = input.startsAt ? new Date(input.startsAt).toISOString() : null;
  const endsAt = input.endsAt ? new Date(input.endsAt).toISOString() : null;
  if (startsAt && endsAt && endsAt <= startsAt) return { ok: false, error: "زمان پایان باید بعد از شروع باشد." };
  const targets = await listDiscountTargetsAdmin();
  const validProducts = new Set(targets.products.map((r) => r.id));
  const validCourses = new Set(targets.courses.map((r) => r.id));
  const productIds = [...new Set(input.productIds)].filter((id) => validProducts.has(id));
  const courseIds = [...new Set(input.courseIds)].filter((id) => validCourses.has(id));
  if (input.scope === "selected" && productIds.length + courseIds.length === 0) return { ok: false, error: "حداقل یک دوره یا محصول را از فهرست انتخاب کن." };
  if (input.scope === "selected" && (productIds.length !== new Set(input.productIds).size || courseIds.length !== new Set(input.courseIds).size)) return { ok: false, error: "فهرست انتخابی معتبر نیست؛ صفحه را تازه‌سازی کن." };
  const row = {
    title, code: input.mode === "coupon" ? code : input.id ? undefined : `AUTO-${crypto.randomUUID()}`,
    discount_mode: input.mode, scope: input.scope, discount_percent: percent, discount_toman: amount,
    active: input.active, starts_at: startsAt, ends_at: endsAt,
    max_redemptions: input.mode === "coupon" ? input.maxRedemptions : null,
    target_product_ids: input.scope === "selected" ? productIds : [],
    target_course_ids: input.scope === "selected" ? courseIds : [],
  };
  const payload = input.id ? Object.fromEntries(Object.entries(row).filter(([key, value]) => key !== "code" || value !== undefined)) : row;
  const { error } = input.id
    ? await store.from("store_coupons").update(payload).eq("id", input.id)
    : await store.from("store_coupons").insert(payload);
  if (error) {
    console.error("[admin/discounts] save:", error.message);
    return { ok: false, error: error.code === "23505" ? "این کد کوپن قبلاً استفاده شده است." : "تخفیف ذخیره نشد." };
  }
  revalidatePath("/admin/discounts");
  revalidatePath("/shop");
  revalidatePath("/shop/bookstore");
  return { ok: true };
}
export async function setDiscountActive(id: string, active: boolean): Promise<Result> {
  const store = await guard();
  if (!store) return { ok: false, error: "دسترسی ادمین لازم است." };
  if (active && !(await discountsReady())) return { ok: false, error: "ابتدا نسخهٔ جدید سرویس پرداخت را نصب و اجرا کن." };
  const { error } = await store.from("store_coupons").update({ active }).eq("id", id);
  if (error) return { ok: false, error: "وضعیت تخفیف تغییر نکرد." };
  revalidatePath("/admin/discounts");
  revalidatePath("/shop");
  return { ok: true };
}
