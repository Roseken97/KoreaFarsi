"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { requestManualMiniPlanPurchase } from "@/lib/chat-agent/credit-actions";

type PaymentResponse = { paymentUrl?: string; error?: string };

export function MiniPlanPurchaseButton({ code }: { code: string }) {
  const [busy, setBusy] = useState<"online" | "manual" | null>(null);
  const [message, setMessage] = useState("");

  async function pay() {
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
          body: JSON.stringify({ planCode: code }),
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
              ? "پی‌پینگ به درخواست پرداخت پاسخ معتبر نداد. کمی بعد دوباره امتحان کن."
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
    <button type="button" onClick={() => void pay()} disabled={busy !== null} className="w-full rounded-full bg-violet px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy === "online" ? "در حال اتصال به درگاه…" : "پرداخت آنلاین"}</button>
    <div className="flex items-center justify-center gap-2 text-xs text-ink-soft" aria-label="درگاه پرداخت زیبال">
      <span>پرداخت از طریق</span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 font-semibold text-ink" dir="rtl">
        {/* Zibal mark from persianlabs/icons, MIT: https://github.com/persianlabs/icons */}
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 text-[#0000b8]" fill="currentColor">
          <path d="M13.8239 5.0285L12.5208 3.7385C12.4239 3.6427 12.2655 3.6427 12.1687 3.7385L9.8816 6.0024C9.7848 6.0983 9.7848 6.2551 9.8816 6.3509L11.1848 7.6409C11.2816 7.7368 11.4401 7.7368 11.5369 7.6409L13.8239 5.377C13.9208 5.2812 13.9208 5.1244 13.8239 5.0285Z"/>
          <path d="M7.4993 5.6618L10.1421 8.2779C10.3385 8.4723 10.3385 8.7902 10.1421 8.9847L5.5041 13.5758C5.3077 13.7701 4.9865 13.7701 4.7901 13.5758L2.1472 10.9597C1.9509 10.7653 1.9509 10.4474 2.1472 10.2529L6.7853 5.6618C6.9817 5.4675 7.3029 5.4675 7.4993 5.6618Z"/>
          <path d="M15.2099 6.3658L17.8527 8.9819C18.0491 9.1762 18.0491 9.4942 17.8527 9.6886L13.2146 14.2797C13.0185 14.474 12.6971 14.474 12.5006 14.2797L9.8579 11.6636C9.6615 11.4693 9.6615 11.1514 9.8579 10.9569L14.4959 6.3658C14.6923 6.1713 15.0135 6.1713 15.2099 6.3658Z"/>
          <path d="M8.8469 12.3591L10.1501 13.6491C10.247 13.7449 10.247 13.9017 10.1501 13.9976L7.8631 16.2614C7.7662 16.3573 7.6079 16.3573 7.511 16.2614L6.2078 14.9715C6.111 14.8756 6.111 14.7188 6.2078 14.623L8.4949 12.3591C8.5917 12.2637 8.7501 12.2637 8.8469 12.3591Z"/>
        </svg>
        <span>زیبال</span>
      </span>
    </div>
    <button type="button" onClick={() => void manual()} disabled={busy !== null} className="w-full rounded-full border border-violet/40 px-4 py-3 text-sm font-semibold text-violet disabled:opacity-60">{busy === "manual" ? "در حال ثبت درخواست…" : "درخواست پرداخت دستی"}</button>
    {message && <p role="status" className="rounded-xl bg-cream px-3 py-2 text-xs leading-5 text-ink-soft">{message}</p>}
  </div>;
}
