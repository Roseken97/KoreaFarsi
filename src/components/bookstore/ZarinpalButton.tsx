"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PaymentGatewayPicker, usePaymentGateways } from "@/components/payments/PaymentGatewayPicker";

type Quote = { baseAmountToman: number; amountToman: number; discountToman: number; couponApplied: boolean };
const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
const money = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export function ZarinpalButton({ productId, label = "پرداخت و خرید" }: { productId: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [message, setMessage] = useState("");
  const { gateways, gateway, setGateway, discountsSupported, status, retry } = usePaymentGateways();

  async function getQuote(code: string) {
    const { data } = await createClient().auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("برای خرید ابتدا وارد حساب شو.");
    const response = await fetch(`${base}/payments/quote`, { method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ productId, couponCode: code }) });
    const result = await response.json() as Quote & { error?: string };
    if (!response.ok) throw new Error(result.error === "coupon_invalid" ? "کد کوپن معتبر یا فعال نیست." : "قیمت نهایی دریافت نشد.");
    return result;
  }
  useEffect(() => {
    if (!discountsSupported) return;
    let cancelled = false;
    getQuote("").then((result) => { if (!cancelled) setQuote(result); }).catch(() => {});
    return () => { cancelled = true; };
  }, [productId, discountsSupported]);
  async function applyCoupon() {
    setBusy(true); setMessage("");
    try {
      const code = coupon.trim().toUpperCase();
      const result = await getQuote(code);
      setQuote(result); setAppliedCode(code);
      setMessage(code ? "کوپن اعمال شد." : "کوپن حذف شد.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "کوپن بررسی نشد."); }
    finally { setBusy(false); }
  }
  async function pay() {
    if (!gateway) return;
    setBusy(true); setMessage("");
    try {
      const { data } = await createClient().auth.getSession();
      const token = data.session?.access_token;
      if (!token) { window.location.href = `/auth/login?next=${encodeURIComponent(window.location.pathname)}`; return; }
      const response = await fetch(`${base}/payments/request`, { method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ productId, gateway, couponCode: appliedCode }) });
      const result = await response.json() as { paymentUrl?: string; error?: string };
      if (!response.ok || !result.paymentUrl) throw new Error(result.error === "discount_unavailable" || result.error === "coupon_invalid" ? "تخفیف منقضی یا نامعتبر شده؛ دوباره بررسی کن." : "اتصال به درگاه پرداخت ممکن نیست.");
      window.location.assign(result.paymentUrl);
    } catch (error) { setMessage(error instanceof Error ? error.message : "پرداخت آماده نشد."); setBusy(false); }
  }
  return <div className="space-y-3">
    <PaymentGatewayPicker gateways={gateways} gateway={gateway} onChange={setGateway} />
    {discountsSupported && <div className="flex gap-2"><input dir="ltr" type="text" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="کد تخفیف" aria-label="کد تخفیف" className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-sm" />
      <button type="button" onClick={() => void applyCoupon()} disabled={busy} className="rounded-xl border border-line px-3 py-2 text-sm disabled:opacity-50">اعمال</button></div>}
    {quote && <p className="text-sm text-ink-soft">مبلغ نهایی: <b className="text-ink">{money(quote.amountToman)} تومان</b>{quote.discountToman > 0 && <span> · تخفیف {money(quote.discountToman)} تومان</span>}</p>}
    <button type="button" onClick={() => void pay()} disabled={busy || !gateway} className="w-full rounded-full bg-indigo px-5 py-3 text-center text-sm font-semibold text-white shadow-soft transition hover:opacity-90 disabled:opacity-60">{busy ? "در حال اتصال…" : status === "loading" ? "در حال بررسی درگاه…" : !gateway ? "درگاه در دسترس نیست" : label}</button>
    {status === "unavailable" && <p role="status" className="text-sm text-ink-soft">درگاه آنلاین فعلاً پاسخ نمی‌دهد. <button type="button" onClick={retry} className="underline">تلاش مجدد</button> · <a href="/contact" className="underline">پشتیبانی</a></p>}
    {message && <p role="status" className="text-xs text-ink-soft">{message}</p>}
  </div>;
}
