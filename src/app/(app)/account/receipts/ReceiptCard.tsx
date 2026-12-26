import Link from "next/link";
import type { Receipt } from "@/lib/payments/receipts";

export function ReceiptCard({ receipt, locale, detailed = false }: { receipt: Receipt; locale: string; detailed?: boolean }) {
  const en = locale === "en";
  const n = new Intl.NumberFormat(en ? "en-US" : "fa-IR");
  const paid = new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(receipt.paidAt));
  const gateway = ({ zibal: en ? "Zibal" : "زیبال", zarinpal: en ? "Zarinpal" : "زرین‌پال", payping: en ? "PayPing" : "پی‌پینگ" } as Record<string, string>)[receipt.gateway] || receipt.gateway;
  return <article className="rounded-3xl border border-line bg-surface p-5 shadow-soft">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs text-ink-soft">{en ? "KoreaFarsi purchase receipt" : "رسید خرید کوریافارسی"}</p>
        <h2 className="mt-1 text-lg font-bold">{receipt.title}</h2>
      </div>
      <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{en ? "Paid" : "پرداخت‌شده"}</span>
    </div>
    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
      <div><dt className="text-ink-soft">{en ? "Amount" : "مبلغ"}</dt><dd className="mt-1 font-bold">{n.format(receipt.amountToman)} {en ? "Toman" : "تومان"}</dd></div>
      <div><dt className="text-ink-soft">{en ? "Date" : "تاریخ پرداخت"}</dt><dd className="mt-1 font-semibold">{paid}</dd></div>
      {detailed && <>
        <div><dt className="text-ink-soft">{en ? "Gateway" : "درگاه"}</dt><dd className="mt-1 font-semibold">{gateway}</dd></div>
        <div><dt className="text-ink-soft">{en ? "Tracking code" : "کد پیگیری"}</dt><dd dir="ltr" className="mt-1 break-all text-end font-semibold">{receipt.reference || "—"}</dd></div>
        <div className="col-span-2"><dt className="text-ink-soft">{en ? "Order number" : "شناسه سفارش"}</dt><dd dir="ltr" className="mt-1 break-all text-end font-semibold">{receipt.id}</dd></div>
      </>}
    </dl>
    {!detailed && <Link href={`/account/receipts/${receipt.id}`} className="mt-4 inline-flex rounded-full border border-violet/35 px-4 py-2 text-sm font-semibold text-violet">{en ? "View receipt" : "مشاهدهٔ رسید"}</Link>}
  </article>;
}
