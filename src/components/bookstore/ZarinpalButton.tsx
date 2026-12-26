"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PaymentGatewayPicker, usePaymentGateways } from "@/components/payments/PaymentGatewayPicker";

export function ZarinpalButton({ productId, label = "پرداخت و خرید" }: { productId: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const { gateways, gateway, setGateway } = usePaymentGateways();
  async function pay() {
    if (!gateway) return;
    setBusy(true);
    try {
      const { data } = await createClient().auth.getSession();
      const token = data.session?.access_token;
      if (!token) { window.location.href = `/auth/login?next=${encodeURIComponent(window.location.pathname)}`; return; }
      const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
      const response = await fetch(`${base}/payments/request`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ productId, gateway }) });
      const result = await response.json();
      if (!response.ok || !result.paymentUrl) throw new Error("payment unavailable");
      window.location.assign(result.paymentUrl);
    } catch { window.alert("در حال حاضر اتصال به درگاه پرداخت ممکن نیست. لطفاً دوباره تلاش کنید."); setBusy(false); }
  }
  return <div><PaymentGatewayPicker gateways={gateways} gateway={gateway} onChange={setGateway} /><button type="button" onClick={pay} disabled={busy || !gateway} className="w-full rounded-full bg-indigo px-5 py-3 text-center text-sm font-semibold text-white shadow-soft transition hover:opacity-90 disabled:opacity-60">{busy ? "در حال اتصال…" : !gateway ? "در حال بررسی درگاه…" : label}</button></div>;
}
