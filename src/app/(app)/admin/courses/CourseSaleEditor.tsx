"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveCourseSale, type CourseSaleProduct } from "@/lib/courses/admin-actions";
import type { Course } from "@/lib/courses/types";
import { toRial, toToman, validRial, tomanGuide } from "@/lib/bookstore/format";

export function CourseSaleEditor({ course, product }: { course: Course; product: CourseSaleProduct | null }) {
  const [price, setPrice] = useState(toRial(product?.price ?? 0));
  const [originalPrice, setOriginalPrice] = useState(toRial(product?.compare_at_prices?.base ?? 0));
  const [status, setStatus] = useState<"available" | "preview" | "coming_soon" | "hidden">(
    product?.is_available && course.is_available ? "available" :
    product?.is_coming_soon ? "coming_soon" :
    course.is_preview || product?.is_preview ? "preview" : "hidden"
  );
  const [featured, setFeatured] = useState(Boolean(product?.is_featured));
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setPrice(product?.price ?? 0);
    setOriginalPrice(product?.compare_at_prices?.base ?? 0);
    setStatus(product?.is_available && course.is_available ? "available" : product?.is_coming_soon ? "coming_soon" : course.is_preview || product?.is_preview ? "preview" : "hidden");
    setFeatured(Boolean(product?.is_featured));
  }, [course.is_available, course.is_preview, product?.is_available, product?.is_preview, product?.is_coming_soon, product?.is_featured, product?.price, product?.compare_at_prices?.base]);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!validRial(price) || !validRial(originalPrice)) { setMessage("مبلغ ریالی باید مضرب ۱۰ باشد."); return; }
    setBusy(true);
    setMessage("");
    const result = await saveCourseSale(course.id, { price: toToman(price), originalPrice: originalPrice ? toToman(originalPrice) : null, status, featured });
    setBusy(false);
    if (result.ok) router.refresh();
    setMessage(result.ok ? "تنظیمات فروش دوره ذخیره شد." : result.error === "price" ? "قیمت فروش باید بیشتر از صفر باشد؛ قیمت قبلی، اگر وارد شود، باید از آن بیشتر باشد." : "تنظیمات فروش ذخیره نشد. دوباره تلاش کن.");
  }
  return <form onSubmit={save} className="space-y-3 rounded-2xl border border-line bg-cream/60 p-4" dir="rtl">
    <h3 className="text-sm font-bold">فروش همین دوره</h3>
    <p className="text-xs leading-5 text-ink-soft">این وضعیت برای خود دوره و محصول فروشگاهی آن، هم در سایت و هم در اپ، با هم ذخیره می‌شود.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-medium">قیمت فروش (ریال)
        <input type="number" min="0" step="10" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3" />
        {price > 0 && <small className="mt-1 block text-ink-soft">معادل: {tomanGuide(price)}</small>}
      </label>
      <label className="text-xs font-medium">قیمت قبل از تخفیف (اختیاری، ریال)
        <input type="number" min="0" step="10" value={originalPrice || ""} onChange={(e) => setOriginalPrice(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3" />
        {originalPrice > 0 && <small className="mt-1 block text-ink-soft">معادل: {tomanGuide(originalPrice)}</small>}
      </label>
    </div>
    <label className="block text-xs font-medium">وضعیت انتشار
      <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm">
        <option value="hidden">ناموجود · پنهان برای همه</option>
        <option value="preview">پیش‌نمایش · فقط مدیر</option>
        <option value="coming_soon">به‌زودی · نمایش عمومی بدون خرید</option>
        <option value="available">منتشر و قابل خرید</option>
      </select>
    </label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />ویژه · نمایش در ابتدای فهرست عمومی</label>
    <button type="submit" disabled={busy} className="rounded-full bg-violet px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{busy ? "در حال ذخیره…" : "ذخیرهٔ فروش دوره"}</button>
    {message && <p role="status" className="text-xs text-ink-soft">{message}</p>}
  </form>;
}
