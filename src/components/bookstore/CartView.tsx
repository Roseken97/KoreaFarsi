"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { ShoppingBagIcon, TrashIcon } from "@/components/icons";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { submitPurchaseRequest } from "@/lib/bookstore/actions";
import { useCart } from "@/lib/bookstore/cart";
import { formatPrice } from "@/lib/bookstore/format";
import { compareAtFor, isPurchasable, priceFor, titles, type Product } from "@/lib/bookstore/types";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import "@/components/courses/approved-course-design.css";
import { ProductCover } from "./ProductCover";
import { ZarinpalButton } from "./ZarinpalButton";
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";
import type { StoreMiniPlan } from "@/app/(app)/shop/bookstore/MiniPlansStoreSection";

export function CartView({ products, plans, ownedIds }: { products: Product[]; plans: StoreMiniPlan[]; ownedIds: string[] }) {
  const { m, locale }=useI18n();
  const t=m.bookstore;
  const fa=locale==="fa";
  const { lines, planCode, selectPlan, hydrated, remove, setQuantity }=useCart();
  const [couponCode, setCouponCode] = useState("");
  const rows=lines.map(line=>{
    const product=products.find(p=>p.slug===line.slug);
    const available=Boolean(product&&isPurchasable(product)&&!product.is_sample);
    const owned=Boolean(product&&ownedIds.includes(product.id));
    const course=product?.category==="course";
    const digital=Boolean(product&&product.category==="book"&&line.format==="pdf"&&product.format.includes("pdf"));
    const price=product?priceFor(product,line.format):0;
    const original=product?compareAtFor(product,line.format):null;
    // The existing gateway charges products.price for one ID, not arbitrary client totals.
    const payable=available&&!owned&&line.quantity===1&&Number(price)===Number(product?.price)&&price>0&&(course||digital);
    return {line,product,available,owned,course,price,original,payable};
  });
  const plan=plans.find(p=>p.public_code===planCode);
  const validPlan=Boolean(plan&&Number(plan.price)>0);
  const payableRows=rows.filter(r=>r.payable);
  const count=rows.reduce((n,r)=>n+r.line.quantity,0)+(planCode?1:0);
  const payableCount=payableRows.length+(validPlan?1:0);
  const total=payableRows.reduce((n,r)=>n+r.price,0)+(validPlan&&plan?Number(plan.price):0);
  const discount=payableRows.reduce((n,r)=>n+Math.max(0,(r.original??r.price)-r.price),0);
  const subtotal=total+discount;
  const fmt=(amount:number)=>formatPrice(amount,locale,m);
  const n=(amount:number)=>formatNumber(amount,locale);
  const checkoutLabel=fa?"تکمیل خرید":"Checkout";
  const countLabel=fa?`${n(count)} محصول`:`${n(count)} items`;
  return <div className="kf-course-design kf-cart-page animate-fade-up">
    <header className="kf-cart-header"><Link href="/shop/bookstore" className="kf-cart-back" aria-label={t.back}><ApprovedCourseArt name="back"/></Link><div><h1>{t.cart.title}</h1><small>장바구니</small></div><div className="kf-cart-count" aria-live="polite"><ShoppingBagIcon width={17} height={17}/>{hydrated?n(count):"—"}</div></header>
    {!hydrated?null:rows.length===0&&!planCode?
      <div className="kf-cart-empty"><span className="grid size-16 place-items-center rounded-3xl bg-blush-soft text-blush"><ShoppingBagIcon width={30} height={30}/></span><p>{t.cart.empty}</p><ButtonLink href="/shop/bookstore" variant="secondary">{t.cart.browse}</ButtonLink></div>:
      <div className="kf-cart-stack">
        <div className="kf-cart-section-title"><h2>{fa?"محصولات سبد":"Cart items"}</h2><span>{countLabel}</span></div>
        <div className="kf-cart-items">
        {rows.map(({line,product,available,owned,course,price,original,payable})=><article key={`${line.slug}-${line.format}`} className="kf-cart-item">
            <div className="kf-cart-item-upper">{product&&<div className="kf-cart-thumb"><ProductCover product={product} sizes="60px" mini/></div>}
              <div className="kf-cart-item-info"><h3>{product?titles(product,locale).primary:line.slug}</h3>
              {product&&<><span className="kf-cart-type">{course?(fa?"دوره آموزشی":"Course"):t.formatsLong[line.format]}</span>
                {line.quantity>1&&<span className="kf-cart-type">{fa?`تعداد: ${n(line.quantity)}`:`Qty: ${n(line.quantity)}`}</span>}
                <div className="kf-cart-price">{original&&original>price?<del>{fmt(original*line.quantity)}</del>:null}<strong>{fmt(price*line.quantity)}</strong></div></>}
              </div><button type="button" onClick={()=>remove(line.slug,line.format)} aria-label={t.cart.remove} className="kf-cart-remove"><TrashIcon width={15} height={15}/></button>
            </div>
            {owned?<p className="kf-cart-state">{fa?"قبلاً خریداری شده است.":"Already purchased."}</p>:!available?<p className="kf-cart-state">{fa?"این محصول فعلاً قابل خرید نیست.":"This item is currently unavailable."}</p>:line.quantity!==1?<div className="kf-cart-state"><p>{fa?"پرداخت فعلی برای یک عدد پشتیبانی می‌شود.":"Checkout supports one item at a time."}</p><button className="text-sm font-bold text-violet" type="button" onClick={()=>setQuantity(line.slug,line.format,1)}>{fa?"تغییر تعداد به یک":"Change quantity to one"}</button></div>:payable&&product?<div className="kf-cart-item-action">{course?<ButtonLink href={`/shop/checkout/${product.slug}`}>{checkoutLabel}</ButtonLink>:<ZarinpalButton productId={product.id} label={checkoutLabel} couponCode={couponCode}/>}</div>:<p className="kf-cart-state">{fa?"خرید آنلاین این نسخه هنوز پشتیبانی نمی‌شود.":"Online checkout for this version is not supported yet."}</p>}
          </article>)}
        {planCode&&<article className="kf-cart-item kf-cart-plan">
          <div className="kf-cart-item-upper"><span className="kf-cart-plan-thumb"><ApprovedCourseArt name="cart"/></span><div className="kf-cart-item-info"><h3>{plan?.name??(fa?"اشتراک دستیار":"Assistant subscription")}</h3>
          {plan&&<><span className="kf-cart-type">{fa?"اشتراک دستیار":"Assistant plan"} · {n(plan.duration_days)} {fa?"روز":"days"}</span><div className="kf-cart-price"><strong>{fmt(Number(plan.price))}</strong></div></>}</div><button type="button" onClick={()=>selectPlan(null)} aria-label={t.cart.remove} className="kf-cart-remove"><TrashIcon width={15} height={15}/></button></div>
          {validPlan&&plan?<div className="kf-cart-item-action"><MiniPlanPurchaseButton code={plan.public_code} onlineOnly label={checkoutLabel} returnPath="/bookstore/cart" couponCode={couponCode}/></div>:<p className="kf-cart-state">{fa?"این اشتراک فعلاً قابل خرید نیست.":"This plan is currently unavailable."}</p>}
        </article>}
        </div>
        <section className="kf-cart-coupon" aria-label={fa?"کد تخفیف":"Discount code"}><div className="kf-cart-coupon-heading"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0-0-4zM12 5v2m0 3v2m0 3v2m0 2v0"/></svg><h2>{fa?"کد تخفیف":"Discount code"}</h2><span>{fa?"اعتبارسنجی هنگام پرداخت":"Validated at checkout"}</span></div><div className="kf-cart-coupon-input"><input aria-label={fa?"کد تخفیف":"Discount code"} placeholder={fa?"کد تخفیف را وارد کن":"Enter promo code"} value={couponCode} onChange={e=>setCouponCode(e.target.value.toUpperCase())}/></div><p>{fa?"کد فقط در سرور و هنگام اتصال به درگاه اعتبارسنجی می‌شود.":"The code is validated server-side when checkout starts."}</p></section>
        <section className="kf-cart-total" aria-label={fa?"خلاصه سفارش":"Order summary"}><div className="kf-cart-total-head"><h2>{fa?"خلاصه سفارش":"Order summary"}</h2><span>{fa?`${n(payableCount)} قابل پرداخت`:`${n(payableCount)} payable`}</span></div><dl>
          <div><dt>{fa?"جمع قیمت اولیه":"Subtotal"}</dt><dd>{fmt(subtotal)}</dd></div>
          <div className="kf-cart-saving"><dt>{fa?"تخفیف محصولات":"Product discount"}</dt><dd>{discount>0?"− ":""}{fmt(discount)}</dd></div>
          <div className="kf-cart-total-final"><dt>{fa?"جمع نهایی":"Total"}</dt><dd>{fmt(total)}</dd></div>
        </dl>{payableCount<count&&<p className="kf-cart-total-note">{fa?"محصولات غیرقابل‌خرید یا قبلاً خریداری‌شده در مبلغ نهایی حساب نشده‌اند.":"Unavailable or already-owned items are excluded from the total."}</p>}
        <p className="kf-cart-total-note">{fa?"درگاه فعلی پرداخت هر محصول یا اشتراک را جداگانه انجام می‌دهد؛ از دکمهٔ تکمیل خرید همان کارت استفاده کن.":"The current gateway processes one item at a time. Use the checkout button on each item."}</p></section>
        <Link href="/shop/bookstore" className="kf-cart-continue">{fa?"ادامه خرید":"Continue shopping"} <ApprovedCourseArt name="detailArrow"/></Link>
      </div>}
  </div>;
}

export function RequestForm({
  lines,
  contactFallback,
  onDone,
  defaultName = "",
  emptyMessage,
}: {
  defaultName?: string;
  /** Shown instead of the cart wording when the requested item is no longer purchasable. */
  emptyMessage?: string;
  lines: { slug: string; format: "pdf" | "physical"; quantity: number }[];
  contactFallback: ReactNode;
  onDone: () => void;
}) {
  const { m } = useI18n();
  const t = m.bookstore.request;
  const [name, setName] = useState(defaultName);
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<{ name?: string; contact?: string }>({});
  const [formError, setFormError] = useState("");
  const [notConfigured, setNotConfigured] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = {
      name: name.trim() ? undefined : t.errors.name,
      contact: contact.trim().length >= 3 ? undefined : t.errors.contact,
    };
    setErrors(next);
    setFormError("");
    if (next.name || next.contact) return;

    setLoading(true);
    const result = await submitPurchaseRequest({ name, contact, message, website, lines }).catch(
      () => ({ ok: false, error: "generic" }) as const,
    );
    setLoading(false);

    if (result.ok) return onDone();
    if (result.error === "not_configured") return setNotConfigured(true);
    if (result.error === "name" || result.error === "contact") return setErrors({ [result.error]: t.errors[result.error] });
    setFormError(result.error === "empty" && emptyMessage ? emptyMessage : t.errors[result.error]);
  }

  if (notConfigured) {
    return (
      <div className="flex flex-col gap-3">
        <Notice>{t.notConfigured}</Notice>
        {contactFallback}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 border-t border-line pt-4">
      <p className="font-semibold">{t.title}</p>
      {formError && <Notice tone="error">{formError}</Notice>}
      <Field label={t.name} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <Field
        label={t.contact}
        ltr
        autoComplete="tel"
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        error={errors.contact}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="request-message" className="text-sm font-medium text-ink">
          {t.message}
        </label>
        <textarea
          id="request-message"
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="rounded-field border border-line bg-surface px-4 py-3 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15"
        />
      </div>
      {/* Honeypot: hidden from people, filled by bots */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />
      <Button type="submit" loading={loading}>
        {t.submit}
      </Button>
    </form>
  );
}
