"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PaymentGatewayPicker, usePaymentGateways } from "@/components/payments/PaymentGatewayPicker";
import { requestManualMiniPlanPurchase } from "@/lib/chat-agent/credit-actions";

type PaymentResponse = { paymentUrl?: string; error?: string };

export function MiniPlanPurchaseButton({ code }: { code: string }) {
  const [busy, setBusy] = useState<"online" | "manual" | null>(null);
  const [message, setMessage] = useState("");
  const { gateways, gateway, setGateway } = usePaymentGateways();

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

  async function manual() {
    setBusy("manual");
    setMessage("");
    const result = await requestManualMiniPlanPurchase(code);
    if (!result.ok && result.error?.startsWith("برای ثبت درخواست")) {
      window.location.assign(`/auth/login?next=${encodeURIComponent("/ai-hub/plans")}`);
      return;
    }
    setMessage(result.ok
      ? (result.duplicate ? "درخواست این پلن قبلاً ثبت شده؛ رسید را برای پشتیبانی بفرست تا بررسی شود." : "درخواست ثبت شد. رسید پرداخت را از بخش پشتیبانی برای ما بفرست؛ بعد از تأیید، پلن خودکار فعال می‌شود.")
      : result.error || "درخواست ثبت نشد.");
    setBusy(null);
  }

  return <div className="mt-4 space-y-2">
    <PaymentGatewayPicker gateways={gateways} gateway={gateway} onChange={setGateway} />
    <button type="button" onClick={() => void pay()} disabled={busy !== null || !gateway} className="w-full rounded-full bg-violet px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy === "online" ? "در حال اتصال به درگاه…" : !gateway ? "در حال بررسی درگاه…" : "پرداخت آنلاین"}</button>
    <button type="button" onClick={() => void manual()} disabled={busy !== null} className="w-full rounded-full border border-violet/40 px-4 py-3 text-sm font-semibold text-violet disabled:opacity-60">{busy === "manual" ? "در حال ثبت درخواست…" : "درخواست پرداخت دستی"}</button>
    {message && <p role="status" className="rounded-xl bg-cream px-3 py-2 text-xs leading-5 text-ink-soft">{message}</p>}
  </div>;
}
