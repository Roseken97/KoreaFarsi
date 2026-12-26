import Link from "next/link";
import type { Receipt } from "@/lib/payments/receipts";

export function ReceiptCard({ receipt, locale, detailed = false }: { receipt: Receipt; locale: string; detailed?: boolean }) {
  const en = locale === "en";
  const n = new Intl.NumberFormat(en ? "en-US" : "fa-IR");
  const paid = new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(receipt.paidAt));
  const gateway = ({ zibal: en ? "Zibal" : "زیبال", zarinpal: en ? "Zarinpal" : "زرین‌پال", payping: en ? "PayPing" : "پی‌پینگ" } as Record<string, string>)[receipt.gateway] || receipt.gateway;
  const assistant = receipt.category === "assistant";
  const heading = en ? (assistant ? "KoreaFarsi assistant subscription receipt" : receipt.category==="course" ? "KoreaFarsi course purchase receipt":"KoreaFarsi purchase receipt") : (assistant ? "رسید خرید اشتراک دستیار کوریافارسی" : receipt.category==="course" ? "رسید خرید دوره آموزشی کوریافارسی":"رسید خرید کوریافارسی");
  const accent = assistant ? "#dcd4f8" : "#fbd4e4";
  return <div className="mx-auto max-w-[400px]">
    {detailed && <div className="mb-5 text-center">
      <svg viewBox="0 0 64 64" width="64" height="64" className="mx-auto drop-shadow-[0_6px_12px_#7460ce30]" aria-hidden="true"><path fill="#9277dd" d="M32 3l8 5.4 9.4.5 3.4 8.8 7.1 6.2-1.8 9.3 1.8 9.3-7.1 6.2-3.4 8.8-9.4.5L32 61l-8-5.4-9.4-.5-3.4-8.8L4.1 39l1.8-9.3-1.8-7 7.1-6.2 3.4-8.8 9.4-.5z"/><path d="M19 32l9 9 17-19" fill="none" stroke="#fff" strokeLinejoin="round" strokeLinecap="round" strokeWidth="5.2"/></svg>
      <h2 className="mt-2 text-xl font-bold">{en ? "Purchase successful!" : "خرید موفق!"}</h2>
      <p className="mt-1 text-[13px] text-ink-soft">{en ? "Thank you for your purchase." : "از خرید شما متشکریم."}</p>
    </div>}
    <article className="relative overflow-hidden rounded-[25px] border border-line bg-white shadow-[0_15px_36px_#2e31511b]" style={{background:`linear-gradient(130deg,${accent},${assistant?"#f5edff":"#fff0f5"})`}}>
      <div className="absolute inset-y-0 start-0 flex w-9 flex-col items-center justify-center gap-2 border-e border-white/60 bg-white/25 text-[10px] font-bold text-violet-deep" aria-hidden="true"><span>✳</span><span className="[writing-mode:vertical-rl] rotate-180 tracking-[.15em]">KOREAFARSI</span></div>
      <div className="ms-9">
        <section className="px-4 py-4">
          <div className="flex items-start justify-between gap-2"><p className="text-[11px] font-semibold text-ink-soft">{heading}</p><span className="shrink-0 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-violet-deep">{en?"Paid":"پرداخت موفق"}</span></div>
          <h2 className="mt-2 text-lg font-bold text-ink">{receipt.title}</h2>
          {assistant && <p className="mt-1 text-xs text-ink-soft">{en ? "KoreaFarsi Korean language assistant" : "دستیار تخصصی زبان کره‌ای کوریافارسی"}</p>}
        </section>
        <div className="relative border-t-2 border-dashed border-white/80"><span className="absolute -left-2.5 -top-3 size-5 rounded-full bg-white" aria-hidden="true"/><span className="absolute -right-2.5 -top-3 size-5 rounded-full bg-white" aria-hidden="true"/></div>
        <section className="px-4 py-4">
          <p className="text-xs text-ink-soft">{en?"Amount paid":"مبلغ پرداختی"}</p>
          <p className="mt-1 text-[23px] font-extrabold">{n.format(receipt.amountToman)} <span className="text-[12px] font-semibold">{en?"Toman":"تومان"}</span></p>
          <dl className="mt-3 space-y-2 border-t border-white/70 pt-3 text-[12px]">
            <div className="flex items-start justify-between gap-3"><dt className="text-ink-soft">{en?"Date and time":"تاریخ و ساعت خرید"}</dt><dd className="text-end font-semibold">{paid}</dd></div>
            {detailed && <>
            <div className="flex items-start justify-between gap-3"><dt className="text-ink-soft">{en?"Tracking code":"شماره پیگیری"}</dt><dd dir="ltr" className="min-w-0 break-all text-end font-semibold">{receipt.reference || "—"}</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-ink-soft">{en?"Gateway":"درگاه"}</dt><dd className="font-semibold">{gateway}</dd></div>
            <div><dt className="text-ink-soft">{en?"Order number":"شناسه سفارش"}</dt><dd dir="ltr" className="mt-1 break-all text-end font-semibold">{receipt.id}</dd></div>
            </>}
          </dl>
          {!detailed && <Link href={`/account/receipts/${receipt.id}`} className="mt-4 inline-flex rounded-full border border-white bg-white/90 px-4 py-2 text-sm font-semibold text-violet">{en?"View receipt":"مشاهدهٔ رسید"}</Link>}
        </section>
      </div>
      <div className="h-2 w-full" aria-hidden="true" style={{background:"radial-gradient(circle at 5px 8px,white 4px,transparent 4.5px) 0 0/10px 8px repeat-x"}}/>
    </article>
  </div>;
}
