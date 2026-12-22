"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function MiniPlanPurchaseButton({ code }: { code: string }) {
  const [busy, setBusy] = useState(false);
  async function pay() {
    setBusy(true);
    try {
      const { data } = await createClient().auth.getSession(); const token = data.session?.access_token;
      if (!token) { window.location.assign(`/auth/login?next=${encodeURIComponent("/ai-hub/plans")}`); return; }
      const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
      const response = await fetch(`${base}/payments/request`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ planCode: code }) });
      const result = await response.json();
      if (!response.ok || !result.paymentUrl) throw new Error("payment unavailable");
      window.location.assign(result.paymentUrl);
    } catch { window.alert("اتصال به درگاه پرداخت برقرار نشد. کمی بعد دوباره امتحان کن."); setBusy(false); }
  }
  return <button type="button" onClick={() => void pay()} disabled={busy} className="mt-4 w-full rounded-full bg-violet px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? "در حال اتصال به درگاه…" : "خرید پلن"}</button>;
}
