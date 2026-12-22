"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { requestManualMiniPlanPurchase } from "@/lib/chat-agent/credit-actions";

export function MiniPlanPurchaseButton({ code }: { code: string }) {
  const [busy, setBusy] = useState<"online" | "manual" | null>(null); const [message, setMessage] = useState("");
  async function pay() {
    setBusy("online");
    try {
      const { data } = await createClient().auth.getSession(); const token = data.session?.access_token;
      if (!token) { window.location.assign(`/auth/login?next=${encodeURIComponent("/ai-hub/plans")}`); return; }
      const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
      const response = await fetch(`${base}/payments/request`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ planCode: code }) });
      const result = await response.json();
      if (!response.ok || !result.paymentUrl) throw new Error("payment unavailable");
      window.location.assign(result.paymentUrl);
    } catch { setMessage("پرداخت آنلاین فعلاً وصل نیست. می‌تونی درخواست پرداخت دستی ثبت کنی."); setBusy(null); }
  }
  async function manual() {
    setBusy("manual"); setMessage("");
    const result = await requestManualMiniPlanPurchase(code);
    if (!result.ok && result.error?.startsWith("برای ثبت درخواست")) { window.location.assign(`/auth/login?next=${encodeURIComponent("/ai-hub/plans")}`); return; }
    setMessage(result.ok ? (result.duplicate ? "درخواست این پلن قبلاً ثبت شده؛ رسید را برای پشتیبانی بفرست تا بررسی شود." : "درخواست ثبت شد. رسید پرداخت را از بخش پشتیبانی برای ما بفرست؛ بعد از تأیید، پلن خودکار فعال می‌شود.") : result.error || "درخواست ثبت نشد.");
    setBusy(null);
  }
  return <div className="mt-4 space-y-2"><button type="button" onClick={() => void pay()} disabled={busy !== null} className="w-full rounded-full bg-violet px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy === "online" ? "در حال اتصال به درگاه…" : "پرداخت آنلاین"}</button><button type="button" onClick={() => void manual()} disabled={busy !== null} className="w-full rounded-full border border-violet/40 px-4 py-3 text-sm font-semibold text-violet disabled:opacity-60">{busy === "manual" ? "در حال ثبت درخواست…" : "درخواست پرداخت دستی"}</button>{message && <p role="status" className="rounded-xl bg-cream px-3 py-2 text-xs leading-5 text-ink-soft">{message}</p>}</div>;
}
