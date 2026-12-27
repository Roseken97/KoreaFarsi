"use client";
import { useEffect, useState } from "react";

export type PaymentGateway = "zibal" | "zarinpal";
const labels: Record<PaymentGateway, string> = { zibal: "زیبال", zarinpal: "زرین‌پال" };
const allowed = (value: string): value is PaymentGateway => value === "zibal" || value === "zarinpal";

export function usePaymentGateways() {
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [gateway, setGateway] = useState<PaymentGateway | null>(null);
  const [discountsSupported, setDiscountsSupported] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [attempt, setAttempt] = useState(0);
  const retry = () => { setStatus("loading"); setAttempt((value) => value + 1); };
  useEffect(() => {
    const controller = new AbortController();
    const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
    async function discover() {
      // Only trust the JSON service response; a proxy's plain-text OK is not gateway readiness.
      for (const path of ["/payments/health", "/health"]) {
        const request = new AbortController();
        const abort = () => request.abort();
        controller.signal.addEventListener("abort", abort, { once: true });
        const timeout = setTimeout(abort, 6000);
        try {
          const response = await fetch(`${base}${path}`, { signal: request.signal, cache: "no-store" });
          if (!response.ok) continue;
          const health = await response.json() as { ok?: boolean; availableGateways?: string[]; gateway?: string; discounts?: boolean };
          if (controller.signal.aborted) return;
          if (!health || health.ok !== true) continue;
          const names = Array.isArray(health.availableGateways) ? health.availableGateways : [health.gateway || ""];
          const available = names.filter(allowed);
          if (!available.length) continue;
          setGateways(available);
          setDiscountsSupported(health.discounts === true);
          setGateway((current) => current && available.includes(current) ? current : available.includes("zibal") ? "zibal" : available[0] || null);
          setStatus("ready");
          return;
        } catch { if (controller.signal.aborted) return; }
        finally { clearTimeout(timeout); controller.signal.removeEventListener("abort", abort); }
      }
      if (!controller.signal.aborted) { setGateway(null); setGateways([]); setDiscountsSupported(false); setStatus("unavailable"); }
    }
    void discover();
    return () => controller.abort();
  }, [attempt]);
  return { gateways, gateway, setGateway, discountsSupported, status, retry };
}

export function PaymentGatewayPicker({ gateways, gateway, onChange }: { gateways: PaymentGateway[]; gateway: PaymentGateway | null; onChange: (gateway: PaymentGateway) => void }) {
  if (gateways.length < 2) return null;
  return <fieldset className="mb-3 space-y-2">
    <legend className="mb-2 text-sm font-semibold">انتخاب درگاه پرداخت</legend>
    {gateways.map((option) => <label key={option} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line px-4 py-3 text-sm">
      <input type="radio" name="payment-gateway" value={option} checked={gateway === option} onChange={() => onChange(option)} className="accent-violet" />
      {labels[option]}
    </label>)}
  </fieldset>;
}
