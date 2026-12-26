import Link from "next/link";
import type { Receipt } from "@/lib/payments/receipts";

export function ReceiptCard({ receipt, locale, detailed = false }: { receipt: Receipt; locale: string; detailed?: boolean }) {
  const en = locale === "en";
  const n = new Intl.NumberFormat(en ? "en-US" : "fa-IR");
  const paid = new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(receipt.paidAt));
  const gateway = ({ zibal: en ? "Zibal" : "زیبال", zarinpal: en ? "Zarinpal" : "زرین‌پال", payping: en ? "PayPing" : "پی‌پینگ" } as Record<string, string>)[receipt.gateway] || receipt.gateway;
  const assistant = receipt.category === "assistant";
  return <article className={`overflow-hidden rounded-[26px] border bg-white shadow-[0_16px_38px_#2e31511f] ${assistant ? "border-[#dfd6f1]" : "border-[#f2dbe4]"}`}>
    <div className={`relative px-5 py-5 ${assistant ? "bg-[linear-gradient(135deg,#dcd4f8,#f5edff)]" : "bg-[linear-gradient(135deg,#fbd4e4,#fff0f5)]"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-ink-soft">{en ? (assistant ? "KoreaFarsi assistant subscription receipt" : receipt.category==="course" ? "KoreaFarsi course purchase receipt":"KoreaFarsi purchase receipt") : (assistant ? "رسید خرید اشتراک دستیار کوریافارسی" : receipt.category==="course" ? "رسید خرید دوره آموزشی کوریافارسی":"رسید خرید کوریافارسی")}</p>
          <h2 className="mt-2 text-lg font-bold text-ink">{receipt.title}</h2>
        </div>
        <span className="shrink-0 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-violet-deep">{en ? "Paid" : "خرید موفق"}</span>
      </div>
    </div>
    <div className={`relative border-t-2 border-dashed px-5 py-5 ${assistant ? "border-[#c9b9e8] bg-[#f7f3ff]" : "border-[#efbfd2] bg-[#fff5f8]"}`}>
    <span aria-hidden="true" className="absolute -left-2.5 -top-3 size-5 rounded-full bg-white"/><span aria-hidden="true" className="absolute -right-2.5 -top-3 size-5 rounded-full bg-white"/><dl className="grid grid-cols-2 gap-3 text-sm">
      <div><dt className="text-ink-soft">{en ? "Amount" : "مبلغ"}</dt><dd className="mt-1 font-bold">{n.format(receipt.amountToman)} {en ? "Toman" : "تومان"}</dd></div>
      <div><dt className="text-ink-soft">{en ? "Date" : "تاریخ پرداخت"}</dt><dd className="mt-1 font-semibold">{paid}</dd></div>
      {detailed && <>
        <div><dt className="text-ink-soft">{en ? "Gateway" : "درگاه"}</dt><dd className="mt-1 font-semibold">{gateway}</dd></div>
        <div><dt className="text-ink-soft">{en ? "Tracking code" : "کد پیگیری"}</dt><dd dir="ltr" className="mt-1 break-all text-end font-semibold">{receipt.reference || "—"}</dd></div>
        <div className="col-span-2"><dt className="text-ink-soft">{en ? "Order number" : "شناسه سفارش"}</dt><dd dir="ltr" className="mt-1 break-all text-end font-semibold">{receipt.id}</dd></div>
      </>}
    </dl>
    {!detailed && <Link href={`/account/receipts/${receipt.id}`} className="mt-4 inline-flex rounded-full border border-violet/35 bg-white px-4 py-2 text-sm font-semibold text-violet">{en ? "View receipt" : "مشاهدهٔ رسید"}</Link>}
    </div>
  </article>;
}
