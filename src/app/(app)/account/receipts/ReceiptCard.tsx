"use client";

import Link from "next/link";
import { useState } from "react";
import type { Receipt } from "@/lib/payments/receipts";

export function ReceiptCard({ receipt, locale, detailed = false }: { receipt: Receipt; locale: string; detailed?: boolean }) {
  const en = locale === "en";
  const n = new Intl.NumberFormat(en ? "en-US" : "fa-IR");
  const paid = new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(receipt.paidAt));
  const gateway = ({ zibal: en ? "Zibal" : "زیبال", zarinpal: en ? "Zarinpal" : "زرین‌پال", payping: en ? "PayPing" : "پی‌پینگ" } as Record<string, string>)[receipt.gateway] || receipt.gateway;
  const assistant = receipt.category === "assistant";
  const [revealed, setRevealed] = useState(false);
  return <article className={`overflow-hidden rounded-[26px] border shadow-[0_16px_38px_#2e31511f] ${assistant ? "border-[#dfd6f1]" : "border-[#f2dbe4]"}`}>
    <div className={`relative px-5 py-5 ${assistant ? "bg-[linear-gradient(135deg,#dcd4f8,#f5edff)]" : "bg-[linear-gradient(135deg,#fbd4e4,#fff0f5)]"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-ink-soft">{en ? "KoreaFarsi purchase receipt" : "رسید خرید کوریافارسی"}</p>
          <h2 className="mt-2 text-lg font-bold text-ink">{receipt.title}</h2>
        </div>
        <span className="shrink-0 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-teal-deep">{en ? "Paid" : "پرداخت‌شده"}</span>
      </div>
    </div>
    <div className={`relative border-t-2 border-dashed px-5 py-5 before:absolute before:-start-3 before:-top-3 before:size-6 before:rounded-full before:border before:border-line before:bg-white after:absolute after:-end-3 after:-top-3 after:size-6 after:rounded-full after:border after:border-line after:bg-white ${assistant ? "border-[#c9b9e8] bg-[#f7f3ff]" : "border-[#efbfd2] bg-[#fff5f8]"}`}>
    <dl className="grid grid-cols-2 gap-3 text-sm">
      <div><dt className="text-ink-soft">{en ? "Amount" : "مبلغ"}</dt><dd className="mt-1 font-bold">{n.format(receipt.amountToman)} {en ? "Toman" : "تومان"}</dd></div>
      <div><dt className="text-ink-soft">{en ? "Date" : "تاریخ پرداخت"}</dt><dd className="mt-1 font-semibold">{paid}</dd></div>
      {detailed && <>
        <div><dt className="text-ink-soft">{en ? "Gateway" : "درگاه"}</dt><dd className="mt-1 font-semibold">{gateway}</dd></div>
        <div><dt className="text-ink-soft">{en ? "Tracking code" : "کد پیگیری"}</dt><dd dir="ltr" className="mt-1 break-all text-end font-semibold">{receipt.reference || "—"}</dd></div>
        <div className="col-span-2"><dt className="text-ink-soft">{en ? "Order number" : "شناسه سفارش"}</dt><dd dir="ltr" className="mt-1 break-all text-end font-semibold">{receipt.id}</dd></div>
      </>}
      {detailed && receipt.category === "course" && receipt.licenceCode && <div className="col-span-2 mt-3 rounded-2xl border border-[#e6c77e] bg-[#fff9e8] p-3">
        <p className="text-xs font-semibold text-[#8a6a22]">{en ? "Course licence" : "لایسنس دوره"}</p>
        <p className="mt-1 text-[11px] text-ink-soft">{en ? "Scratch the hologram to reveal your personal code." : "برای نمایش کد شخصی، روکش هولوگرام را با لمس یا ماوس کنار بزن."}</p>
        <button type="button" onClick={() => setRevealed(true)} className="mt-2 w-full rounded-xl border border-[#e6c77e] bg-white px-3 py-3 text-center font-mono text-sm tracking-wider text-ink" dir="ltr">
          {revealed ? receipt.licenceCode : <span className="font-sans text-xs text-[#8a6a22]">{en ? "Scratch / reveal licence" : "خراشیدن و نمایش لایسنس"}</span>}
        </button>
      </div>}
    </dl>
    {!detailed && <Link href={`/account/receipts/${receipt.id}`} className="mt-4 inline-flex rounded-full border border-violet/35 bg-white px-4 py-2 text-sm font-semibold text-violet">{en ? "View receipt" : "مشاهدهٔ رسید"}</Link>}
    </div>
  </article>;
}
