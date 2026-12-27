"use client";
import { useState, type FormEvent } from "react";
import { saveCourseSale, type CourseSaleProduct } from "@/lib/courses/admin-actions";
import type { Course } from "@/lib/courses/types";

export function CourseSaleEditor({ course, product }: { course: Course; product: CourseSaleProduct | null }) {
  const [price, setPrice] = useState(product?.price ?? 0);
  const [originalPrice, setOriginalPrice] = useState(product?.compare_at_prices?.base ?? 0);
  const [forSale, setForSale] = useState(Boolean(product?.is_available && course.is_available && !product.is_coming_soon));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const result = await saveCourseSale(course.id, { price, originalPrice: originalPrice || null, forSale });
    setBusy(false);
    setMessage(result.ok ? "تنظیمات فروش دوره ذخیره شد." : result.error === "price" ? "قیمت فروش باید بیشتر از صفر باشد؛ قیمت قبلی، اگر وارد شود، باید از آن بیشتر باشد." : "تنظیمات فروش ذخیره نشد. دوباره تلاش کن.");
  }
  return <form onSubmit={save} className="space-y-3 rounded-2xl border border-line bg-cream/60 p-4" dir="rtl">
    <h3 className="text-sm font-bold">فروش همین دوره</h3>
    <p className="text-xs leading-5 text-ink-soft">قیمت و تخفیف این دوره مستقل از دوره‌ها و محصولات دیگر است. با روشن‌کردن فروش، دوره و محصول متصل به آن برای خرید نمایش داده می‌شوند.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-medium">قیمت فروش (تومان)
        <input type="number" min="0" step="1" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3" />
      </label>
      <label className="text-xs font-medium">قیمت قبل از تخفیف (اختیاری، تومان)
        <input type="number" min="0" step="1" value={originalPrice || ""} onChange={(e) => setOriginalPrice(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3" />
      </label>
    </div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={forSale} onChange={(e) => setForSale(e.target.checked)} />نمایش برای فروش</label>
    <button type="submit" disabled={busy} className="rounded-full bg-violet px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{busy ? "در حال ذخیره…" : "ذخیرهٔ فروش دوره"}</button>
    {message && <p role="status" className="text-xs text-ink-soft">{message}</p>}
  </form>;
}
