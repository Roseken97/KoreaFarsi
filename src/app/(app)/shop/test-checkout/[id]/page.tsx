import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/profile";
import { NOINDEX } from "@/lib/seo";
import type { Product } from "@/lib/bookstore/types";
import { CheckoutView } from "../../checkout/[slug]/CheckoutView";

export const metadata: Metadata = { title: "خرید آزمایشی ادمین", robots: NOINDEX };
export const dynamic = "force-dynamic";

export default async function AdminTestCheckout({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const principal = await getAdminUser();
  if (!principal) redirect(`/auth/login?next=/shop/test-checkout/${encodeURIComponent(id)}`);
  if (!["superadmin", "admin"].includes(principal.adminRole)) notFound();
  const store = supabaseAdmin();
  if (!store) notFound();
  const { data: product, error } = await store.from("products").select("*").eq("id", id).maybeSingle();
  if (error || !product || product.is_available || !product.admin_test_purchase_enabled || product.admin_test_buyer_id !== principal.id || product.is_coming_soon || Number(product.price) <= 0) notFound();
  const profile = await getProfile();
  return <div className="animate-fade-up max-w-2xl">
    <h1 className="mb-2 text-xl font-bold">خرید واقعی آزمایشی ادمین</h1>
    <p className="mb-5 rounded-card bg-cream p-4 text-sm leading-7 text-ink-soft">این محصول منتشر نشده است. پرداخت واقعی با قیمت فعلی محصول انجام می‌شود و پس از موفقیت، رسید در حساب تو ثبت خواهد شد. خرید آزمایشی را پس از بررسی از پنل محصول خاموش کن.</p>
    <CheckoutView product={product as Product} defaultName={profile?.name ?? ""} contactFallback={null} successHref="/account/receipts" adminTest />
  </div>;
}
