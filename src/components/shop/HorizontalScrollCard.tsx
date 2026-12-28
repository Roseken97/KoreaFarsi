"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CoverMedia } from "@/components/media/CoverMedia";
import { StoreCoverVideo } from "./StoreCoverVideo";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import { formatNumber, fmt, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { levelBucket } from "@/lib/courses/types";
import { formatAmount, levelLabel } from "@/lib/bookstore/format";
import { useCart } from "@/lib/bookstore/cart";
import type { Format } from "@/lib/bookstore/types";

export type ApprovedCardTone = "four-skills" | "specialized" | "books" | "starter" | "plus" | "pro";
const tones: Record<ApprovedCardTone,string[]> = {
  "four-skills":["#4275b7","#c7deff","#e1efff","#f0f6ff","#d7e6fb"],
  specialized:["#8b76b6","#e6dbf3","#eee7fa","#f8f4fc","#e8dff2"],
  books:["#b75e86","#f7bfd9","#ffe0ec","#fff1f6","#f3d9e7"],
  starter:["#b27652","#f6d5bd","#fff1e0","#fff5ed","#f0ded0"],
  plus:["#6785a6","#d8e6f4","#eef6ff","#f0f6fc","#dce7f1"],
  pro:["#b68a43","#f7e1a9","#fff4d6","#fff9ea","#f1e4c4"]
};
export function approvedCardStyle(tone:ApprovedCardTone):CSSProperties {
  const [cc,a1,a2,ft,line]=tones[tone];
  return {"--approved-cc":cc,"--approved-art1":a1,"--approved-art2":a2,"--approved-ft":ft,"--approved-line":line} as CSSProperties;
}
type Props = {
  title:string;level?:string|null;badge?:string|null;features?:string[];image?:string|null;video?:string|null;price?:number|null;compareAt?:number|null;
  category?: "four-skills"|"specialized";tone?:ApprovedCardTone;isNew?:boolean;featured?:boolean;hidden?:boolean;recommended?:boolean;
  actionLabel:string; actionHref:string|null; detailHref?:string|null;locale:Locale;
  cart?:{slug:string;format:Format}; cartChoices?:{slug:string;options:{format:Format;price:number}[]}; medal?:ReactNode; extraActions?:ReactNode;
  koreanLabel?:string; rating?:number|null; ratingCount?:number;
};
export function HorizontalScrollCard({title,level,badge,features=[],image,video,price,compareAt,category,tone=category??"books",isNew,featured=false,hidden,recommended=false,
  actionLabel,actionHref,detailHref,locale,cart,cartChoices,medal,extraActions,koreanLabel,rating,ratingCount}:Props) {
  const {m}=useI18n();const t=m.bookstore.shop; const [chooseFormat,setChooseFormat]=useState(false);
  const formatDialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{if(chooseFormat&&!formatDialog.current?.open)formatDialog.current?.showModal()},[chooseFormat]);
  const {addOnce,lines}=useCart();
  const added=Boolean(cart&&lines.some(line=>line.slug===cart.slug&&line.format===cart.format));
  const hasChoice=Boolean(cartChoices&&lines.some(line=>line.slug===cartChoices.slug));
  const fa=locale==="fa";
  const discount=typeof price==="number"&&compareAt&&compareAt>price?Math.round((1-price/compareAt)*100):0;
  const ko=koreanLabel ?? (tone==="four-skills"?"한국어 4대 기능":tone==="specialized"?"한글 강좌":tone==="books"?"한글 교재":"AI 튜터");
  const detail=detailHref??actionHref;
  const legacyProduct=tone==="four-skills"||tone==="specialized"||tone==="books";
  const bucket=levelBucket(level??null);
  const levelTag=badge??(level?(bucket?m.courses.levels[bucket]:level.toLowerCase()==="basic"?(fa?"مقدماتی":"Basic"):levelLabel(level,m)):null);
  const shortFeatures=features.filter(Boolean);
  return <article className={`store-prod approved-store-card kf-vertical-store-card${legacyProduct?" kf-legacy-store-product":""}${legacyProduct&&hidden?" kf-legacy-admin-hidden":""}${recommended&&!legacyProduct?" kf-recommended-plan":""}`} style={approvedCardStyle(tone)}>
    <div className="approved-main">
      <div className="approved-visual" data-cover-video={video&&legacyProduct&&!medal?true:undefined}>
        {medal??(image?<div className="kf-course-media"><CoverMedia image={image} sizes={legacyProduct?"180px":"106px"} alt={title}/></div>:<ApprovedCourseArt name={tone==="books"?"bookLane":"courseArt"} className="store-course-svg"/>)}
        {!medal&&<StoreCoverVideo src={video} kind={tone==="four-skills"||tone==="specialized"||tone==="books"?tone:"assistant"}/>}
        {recommended&&!legacyProduct&&<span className="kf-plan-recommended-badge"><svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M8 1.2 9.9 6.1 14.8 8l-4.9 1.9L8 14.8 6.1 9.9 1.2 8l4.9-1.9Z"/></svg>{fa?"پیشنهادی":"Recommended"}</span>}
        {legacyProduct?<div className="kf-product-badges">
          {discount>0&&<span className="approved-discount">{fmt(t.off,{n:formatNumber(discount,locale)})}</span>}
          {featured&&!hidden&&<span className="kf-card-status">{fa?"ویژه":"Featured"}</span>}
          {isNew&&<span className="kf-card-status">{t.new}</span>}
          {hidden&&<span className="kf-card-status kf-card-status-hidden">{t.hidden}</span>}
        </div>:discount>0&&<span className="approved-discount">{fmt(t.off,{n:formatNumber(discount,locale)})}</span>}
      </div>
      <div className="approved-info">
        <div className="approved-meta"><small lang="ko" dir="ltr">{ko}</small><span className="approved-rating"><ApprovedCourseArt name="star"/><b>{typeof rating==="number"&&ratingCount?rating.toLocaleString(fa?"fa-IR":"en-US",{maximumFractionDigits:1}):"—"}</b>{ratingCount? <span>({formatNumber(ratingCount,locale)})</span>:null}</span></div>
        {legacyProduct?<h3 dir="auto">{title}</h3>:<div className="kf-plan-name"><h3 dir="auto">{title}</h3>{badge&&<span className="kf-plan-duration-mini" dir="auto"><svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"><circle cx="8" cy="8" r="5.6"/><path d="M8 4.7V8l2.2 1.4"/></svg>{badge}</span>}</div>}
        {legacyProduct&&(levelTag||shortFeatures.length>0)?<div className="kf-product-micro-features" aria-label={fa?"ویژگی‌ها":"Features"}>
          {levelTag&&<span className="kf-store-micro-level" dir="auto"><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3.5 12V9M8 12V6M12.5 12V3"/><path strokeWidth="2.1" d={bucket==="advanced"?"M3.5 12V9M8 12V6M12.5 12V3":bucket==="intermediate"?"M3.5 12V9M8 12V6":"M3.5 12V9"}/></svg>{levelTag}</span>}
          {shortFeatures.length>0&&<span className="kf-store-micro-copy">{shortFeatures.map((feature,i)=><span key={i} dir="auto">{feature}</span>)}</span>}
        </div>:null}
        {!legacyProduct&&shortFeatures.length>0&&<ul className="kf-plan-micro-list" aria-label={fa?"ویژگی‌های اشتراک":"Subscription features"}>{shortFeatures.map((feature,i)=><li key={i}><span dir="auto">{feature}</span></li>)}</ul>}
        {!legacyProduct&&(isNew||hidden)&&<span className="kf-card-status">{hidden?t.hidden:t.new}</span>}
        <div className="approved-price"><strong>{typeof price==="number"?formatAmount(price,locale):"—"} <small>{m.bookstore.currency}</small></strong>{discount>0&&compareAt&&<del>{formatAmount(compareAt,locale)}</del>}</div>
      </div>
    </div>
    <div className="approved-actions">
      {extraActions??<>
        {cart ? added?<Link href="/bookstore/cart" className="approved-add"><ApprovedCourseArt name="cart"/>{fa?"مشاهده سبد خرید":"View cart"}</Link>:<button type="button" className="approved-add" onClick={()=>addOnce(cart.slug,cart.format)}><ApprovedCourseArt name="cart"/>{fa?"افزودن به سبد خرید":"Add to cart"}</button>
          :cartChoices?<button type="button" className="approved-add" onClick={()=>setChooseFormat(true)}><ApprovedCourseArt name="cart"/>{fa?"افزودن به سبد خرید":"Add to cart"}</button>
          : actionHref?<Link href={actionHref} className="approved-add"><ApprovedCourseArt name="cart"/>{actionLabel}</Link>:<button type="button" className="approved-add" disabled><ApprovedCourseArt name="cart"/>{actionLabel}</button>}
        {detail?<Link href={detail} className="approved-details">{fa?"مشاهده جزئیات":"View details"}<ApprovedCourseArt name="detailArrow"/></Link>:<button className="approved-details" type="button" disabled>{fa?"مشاهده جزئیات":"View details"}<ApprovedCourseArt name="detailArrow"/></button>}
      </>}
    </div>
    {chooseFormat&&cartChoices&&<dialog ref={formatDialog} className="kf-plan-dialog kf-plan-compact-details" aria-label={fa?"انتخاب نسخه کتاب":"Choose book format"} onClose={()=>setChooseFormat(false)}><div>
      <header><strong>{fa?"انتخاب نسخه کتاب":"Choose book format"}</strong><button autoFocus type="button" aria-label={fa?"بستن":"Close"} onClick={()=>formatDialog.current?.close()}>×</button></header>
      <p>{title}</p><ul>{cartChoices.options.map(opt=><li key={opt.format}><button type="button" className="kf-format-option" onClick={()=>{addOnce(cartChoices.slug,opt.format);formatDialog.current?.close()}}><span>{m.bookstore.formatsLong[opt.format]}</span><strong>{formatAmount(opt.price,locale)} {m.bookstore.currency}</strong></button></li>)}</ul>
      {hasChoice&&<Link href="/bookstore/cart" className="kf-plan-cart-cta">{fa?"مشاهده سبد خرید":"View cart"}</Link>}
    </div></dialog>}
  </article>;
}
