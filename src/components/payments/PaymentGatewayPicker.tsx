"use client";
import { useEffect, useState } from "react";

export type PaymentGateway = "zibal" | "zarinpal";
const labels: Record<PaymentGateway, string> = { zibal: "زیبال", zarinpal: "زرین‌پال" };
const allowed = (value: string): value is PaymentGateway => value === "zibal" || value === "zarinpal";

export function usePaymentGateways() {
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [gateway, setGateway] = useState<PaymentGateway | null>(null);
  const [discountsSupported, setDiscountsSupported] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const base = process.env.NEXT_PUBLIC_PAYMENT_API_URL || "https://pay.koreafarsi.ir";
    async function checkGateways() {
      try {
        const response = await fetch(`${base}/health`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("health_unavailable");
        const health = await response.json() as { availableGateways?: string[]; gateway?: string; discounts?: boolean };
        if (controller.signal.aborted) return;
        const names = Array.isArray(health.availableGateways) ? health.availableGateways : [health.gateway || ""];
        const available = names.filter(allowed);
        setGateways(available);
        setDiscountsSupported(health.discounts === true);
        setGateway((current) => current && available.includes(current) ? current : available.includes("zibal") ? "zibal" : available[0] || null);
      } catch {
        // nginx may answer /health with plain "OK" and no CORS; probe the real API route.
        try {
          const response = await fetch(`${base}/payments/request`, { signal: controller.signal, cache: "no-store" });
          const result = await response.json() as { error?: string };
          if (controller.signal.aborted || response.status !== 404 || result.error !== "not_found") return;
          const available: PaymentGateway[] = ["zibal", "zarinpal"];
          setGateways(available);
          setDiscountsSupported(true);
          setGateway((current) => current && available.includes(current) ? current : "zibal");
        } catch { /* Leave checkout disabled when the payment service cannot be reached. */ }
      }
    }
    void checkGateways();
    return () => controller.abort();
  }, []);
  return { gateways, gateway, setGateway, discountsSupported };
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
