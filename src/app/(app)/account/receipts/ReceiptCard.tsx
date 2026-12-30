"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { Receipt } from "@/lib/payments/receipts";
import { ScratchLicence } from "./ScratchLicence";
import "./approved-receipt.css";

export function ReceiptCard({ receipt, locale, detailed = false }: { receipt: Receipt; locale: string; detailed?: boolean }) {
  const en = locale === "en";
  const n = new Intl.NumberFormat(en ? "en-US" : "fa-IR");
  const paid = new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(receipt.paidAt));
  const assistant = receipt.category === "assistant";
  const course = receipt.category === "course";
  const stampId = useId();
  const [detailsOpen, setDetailsOpen] = useState(false);
  if (receipt.isTest) return <section className={`kf-receipt ${detailed ? "is-detailed" : "is-summary"}`} dir={en ? "ltr" : "rtl"}>
    <div className="course">
      {detailed && <div className="nav"><span>{en ? "Test receipt" : "رسید آزمایشی"}</span><Link href="/account/receipts" className="preview-tag">{en ? "All receipts" : "همهٔ رسیدها"}</Link></div>}
      <div className="ticket-shell"><article className="ticket">
        <aside className="edge"><span className="small-star">✳</span><b>KOREAFARSI</b></aside>
        <section className="ticket-intro">
          <div className="meta"><span>{en ? "Payment simulation" : "شبیه‌سازی پرداخت موفق"}</span><span className="active">{en ? "TEST" : "آزمایشی"}</span></div>
          <h2 className="name">{receipt.title}</h2>
        </section>
        <div className="ticket-divider" />
        <section className="ticket-bottom">
          <div className="amount"><span className="label">{en ? "Displayed product price" : "قیمت نمایشی محصول"}</span><strong>{n.format(receipt.amountToman)} <small>{en ? "Toman" : "تومان"}</small></strong></div>
          <div className="data"><div className="row"><span className="label">{en ? "Simulation date" : "تاریخ شبیه‌سازی"}</span><strong>{paid}</strong></div>
            <div className="row"><span className="label">{en ? "Gateway reference" : "شماره پیگیری درگاه"}</span><strong>—</strong></div></div>
          <p className="license-note">{receipt.licenceOutcome === "issued" ? (en ? "A real licence was issued for this account." : "لایسنس برای این حساب صادر شد.") : receipt.licenceOutcome === "existing" ? (en ? "An active licence already existed; no new code was issued." : "لایسنس فعال قبلی وجود داشت؛ کد جدید صادر نشد.") : receipt.licenceOutcome === "preview" ? (en ? "Your current licence is burned. A separate sample code is shown below to preview the purchase experience." : "لایسنس فعلی سوخته است. برای دیدن تجربهٔ خرید، کد آزمایشی جداگانه زیر نمایش داده می‌شود.") : null}</p>
          <p className="license-note">{receipt.accessGranted ? (en ? "Product access was granted." : "دسترسی محصول ثبت شد.") : (en ? "Product access already existed." : "دسترسی محصول از قبل وجود داشت.")}</p>
          <p className="license-note">{en ? "No payment was made. This is not a financial receipt." : "پرداختی انجام نشده است؛ این رسید اعتبار مالی ندارد."}</p>
          {detailed && receipt.licenceCode && course && ["issued", "existing", "preview"].includes(receipt.licenceOutcome ?? "") && <ScratchLicence code={receipt.licenceCode} en={en} testOnly={receipt.licenceOutcome === "preview"}/>}
        </section>
      </article></div>
      <div className="actions">{detailed ? <button className="secondary" type="button" onClick={() => window.print()}>{en ? "Save test receipt PDF" : "ذخیره رسید آزمایشی"}</button> : <Link className="secondary" href={`/account/receipts/${receipt.id}`}>{en ? "View test receipt" : "مشاهدهٔ رسید آزمایشی"}</Link>}</div>
    </div>
  </section>;
  const title = assistant ? (en ? "Subscription receipt" : "رسید اشتراک") : course ? (en ? "KoreaFarsi course purchase receipt" : "رسید خرید دوره آموزشی کوریافارسی") : (en ? "KoreaFarsi purchase receipt" : "رسید خرید کوریافارسی");
  const gateway = ({ zibal: en ? "Zibal" : "زیبال", zarinpal: en ? "Zarinpal" : "زرین‌پال", payping: en ? "PayPing" : "پی‌پینگ" } as Record<string, string>)[receipt.gateway] || receipt.gateway;
  return <section className={`kf-receipt ${detailed ? "is-detailed" : "is-summary"}`} dir={en ? "ltr" : "rtl"}>
    <div className={assistant ? "assistant" : "course"}>
      {detailed && <>
        <div className="nav"><span>{en ? "Purchase receipt" : "رسید خرید"}</span><Link href="/account/receipts" className="preview-tag">{en ? "All receipts" : "همهٔ رسیدها"}</Link></div>
        <header className="hero">
          <div className="seal"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id={stampId} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ab91f7"/><stop offset="1" stopColor="#7460ce"/></linearGradient></defs>
            <path fill={`url(#${stampId})`} d="M32 3l8 5.4 9.4.5 3.4 8.8 7.1 6.2-1.8 9.3 1.8 9.3-7.1 6.2-3.4 8.8-9.4.5L32 61l-8-5.4-9.4-.5-3.4-8.8-7.1-6.2L6 30.8l-1.9-7 7.1-6.2 3.4-8.8 9.4-.5z"/>
            <path d="M19 32l9 9 17-19" fill="none" stroke="#fff" strokeLinejoin="round" strokeLinecap="round" strokeWidth="5.2"/>
          </svg></div>
          <h1>{en ? "Purchase successful!" : "خرید موفق!"}</h1>
          <p>{en ? "Thank you for your purchase." : "از خرید شما متشکریم."}<br/>{en ? "Your payment was successful." : "پرداخت شما با موفقیت انجام شد."}</p>
        </header>
      </>}
      <div className="ticket-shell">
        <article className="ticket">
          <aside className="edge"><span className="small-star">✳</span><b>KOREAFARSI</b></aside>
          <section className="ticket-intro">
            <div className="meta"><span>{title}</span><span className="active">{en ? "Paid" : "پرداخت‌شده"}</span></div>
            <h2 className="name">{receipt.title}</h2>
            {assistant && <p className="sub">{en ? "KoreaFarsi Korean language assistant" : "دستیار تخصصی زبان کره‌ای کوریافارسی"}</p>}
          </section>
          <div className="ticket-divider" />
          <section className="ticket-bottom">
            <div className="amount"><span className="label">{en ? "Amount paid" : "مبلغ پرداختی"}</span><strong>{n.format(receipt.amountToman)} <small>{en ? "Toman" : "تومان"}</small></strong></div>
            <div className="data">
              <div className="row"><span className="label">{en ? "Date and time" : "تاریخ و ساعت خرید"}</span><strong>{paid}</strong></div>
              <div className="row"><span className="label">{en ? "Tracking code" : "شماره پیگیری"}</span><strong className="ref">{receipt.reference || "—"}</strong></div>
              {detailed && detailsOpen && <>
                <div className="row"><span className="label">{en ? "Gateway" : "درگاه پرداخت"}</span><strong>{gateway}</strong></div>
                <div className="row"><span className="label">{en ? "Order number" : "شناسه سفارش"}</span><strong className="ref break-all">{receipt.id}</strong></div>
              </>}
            </div>
            {detailed && course && receipt.licenceCode && <ScratchLicence code={receipt.licenceCode} en={en}/>}
          </section>
        </article>
      </div>
      {detailed ? <>
        <div className="actions">
          <Link className="primary" href={assistant ? "/ai-hub" : course ? "/courses" : "/library"}>{assistant ? (en ? "Open the assistant" : "ورود به دستیار") : course ? (en ? "Open my courses" : "ورود به دوره‌ها") : (en ? "Open my library" : "ورود به کتابخانه")}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7 7-7-7 7-7"/></svg>
          </Link>
          <button className="secondary" type="button" onClick={() => window.print()}>{en ? "Save receipt PDF" : "ذخیره رسید PDF"}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 3v12m-5-5 5 5 5-5M5 17v3h14v-3"/></svg>
          </button>
          <button className="kf-receipt-detail-toggle" aria-expanded={detailsOpen} type="button" onClick={() => setDetailsOpen(v => !v)}>{en ? "Payment details" : "جزئیات پرداخت"}</button>
        </div>
        <div className="footer">{en ? "KoreaFarsi · Korean language learning platform" : "کوریافارسی · پلتفرم تخصصی زبان کره‌ای"}</div>
      </> : <div className="actions"><Link className="secondary" href={`/account/receipts/${receipt.id}`}>{en ? "View receipt" : "مشاهدهٔ رسید"}</Link></div>}
    </div>
  </section>;
}
