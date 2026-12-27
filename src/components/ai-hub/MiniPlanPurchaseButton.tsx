"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PaymentGatewayPicker, usePaymentGateways } from "@/components/payments/PaymentGatewayPicker";

type PaymentResponse = { paymentUrl?: string; error?: string };

export function MiniPlanPurchaseButton({ code }: { code: string }) {
  const [busy, setBusy] = useState<"online" | null>(null);
  const [message, setMessage] = useState("");
  const { gateways, gateway, setGateway, status, retry } = usePaymentGateways();

  async function pay() {
    if (!gateway) return;
    setBusy("online");
    setMessage("");
    try {
      const { data } = await createClient().auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        window.location.assign(`/auth/login?next=${encodeURIComponent("/ai-hub/plans")}`);
        return;
      }

      const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
      let response: Response;
      try {
        response = await fetch(`${base}/payments/request`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify({ planCode: code, gateway }),
        });
      } catch {
        setMessage("ارتباط مرورگر با سرویس پرداخت برقرار نشد. صفحه را تازه‌سازی کن و دوباره امتحان کن.");
        setBusy(null);
        return;
      }

      let result: PaymentResponse = {};
      try { result = await response.json() as PaymentResponse; } catch { /* Report the HTTP status below. */ }
      if (!response.ok) {
        const detail = result.error || `HTTP ${response.status}`;
        const userMessage = response.status === 401
          ? "نشست ورودت منقضی شده؛ دوباره وارد حساب شو و تلاش کن."
          : response.status === 400
            ? "این پلن فعلاً برای خرید در دسترس نیست."
            : response.status === 502
              ? "درگاه انتخاب‌شده به درخواست پرداخت پاسخ معتبر نداد. کمی بعد دوباره امتحان کن."
              : `درخواست پرداخت ناموفق بود (${detail}).`;
        setMessage(userMessage);
        setBusy(null);
        return;
      }
      if (!result.paymentUrl) {
        setMessage("سرور پاسخ داد اما لینک پرداخت نفرستاد. پشتیبانی را مطلع کن.");
        setBusy(null);
        return;
      }
      window.location.assign(result.paymentUrl);
    } catch {
      setMessage("خطا در آماده‌سازی پرداخت. صفحه را تازه‌سازی کن و دوباره امتحان کن.");
      setBusy(null);
    }
  }

  return <div className="mt-4 space-y-2">
    <PaymentGatewayPicker gateways={gateways} gateway={gateway} onChange={setGateway} />
    <button type="button" onClick={() => void pay()} disabled={busy !== null || !gateway} className="w-full rounded-full bg-violet px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy === "online" ? "در حال اتصال به درگاه…" : status === "loading" ? "در حال بررسی درگاه…" : !gateway ? "درگاه در دسترس نیست" : "پرداخت آنلاین"}</button>
    {status === "unavailable" && <p role="status" className="text-sm text-ink-soft">درگاه آنلاین فعلاً پاسخ نمی‌دهد. <button type="button" onClick={retry} className="underline">تلاش مجدد</button> · <a href="/contact" className="underline">پشتیبانی</a></p>}
    {message && <p role="status" className="rounded-xl bg-cream px-3 py-2 text-xs leading-5 text-ink-soft">{message}</p>}
  </div>;
}
