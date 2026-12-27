"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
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
  title:string;level?:string|null;badge?:string|null;image?:string|null;video?:string|null;price?:number|null;compareAt?:number|null;
  category?: "four-skills"|"specialized";tone?:ApprovedCardTone;isNew?:boolean;hidden?:boolean;
  actionLabel:string; actionHref:string|null; detailHref?:string|null;locale:Locale;
  cart?:{slug:string;format:Format}; medal?:ReactNode; extraActions?:ReactNode;
  koreanLabel?:string; rating?:number|null; ratingCount?:number;
};
export function HorizontalScrollCard({title,level,badge,image,video,price,compareAt,category,tone=category??"books",isNew,hidden,
  actionLabel,actionHref,detailHref,locale,cart,medal,extraActions,koreanLabel,rating,ratingCount}:Props) {
  const {m}=useI18n();const t=m.bookstore.shop; const [added,setAdded]=useState(false);
  const {add}=useCart();
  const fa=locale==="fa";
  const discount=typeof price==="number"&&compareAt&&compareAt>price?Math.round((1-price/compareAt)*100):0;
  const ko=koreanLabel ?? (tone==="four-skills"?"한국어 4대 기능":tone==="specialized"?"한글 강좌":tone==="books"?"한글 교재":"AI 튜터");
  const detail=detailHref??actionHref;
  const legacyProduct=tone==="four-skills"||tone==="specialized"||tone==="books";
  const bucket=levelBucket(level??null);
  const levelTag=badge??(level?(tone==="books"?levelLabel(level,m):bucket?m.courses.levels[bucket]:level):null);
  return <article className={`store-prod approved-store-card kf-vertical-store-card${legacyProduct?" kf-legacy-store-product":""}${legacyProduct&&hidden?" kf-legacy-admin-hidden":""}`} style={approvedCardStyle(tone)}>
    <div className="approved-main">
      <div className="approved-visual" data-cover-video={video&&legacyProduct&&!medal?true:undefined}>
        {medal??(image?<div className="kf-course-media"><CoverMedia image={image} sizes={legacyProduct?"180px":"106px"} alt={title}/></div>:<ApprovedCourseArt name={tone==="books"?"bookLane":"courseArt"} className="store-course-svg"/>)}
        {!medal&&<StoreCoverVideo src={video} kind={tone==="four-skills"||tone==="specialized"||tone==="books"?tone:"assistant"} locale={locale}/>}
        {legacyProduct?<div className="kf-product-badges">
          {discount>0&&<span className="approved-discount">{fmt(t.off,{n:formatNumber(discount,locale)})}</span>}
          {isNew&&<span className="kf-card-status">{t.new}</span>}
          {hidden&&<span className="kf-card-status kf-card-status-hidden">{t.hidden}</span>}
        </div>:discount>0&&<span className="approved-discount">{fmt(t.off,{n:formatNumber(discount,locale)})}</span>}
      </div>
      <div className="approved-info">
        <div className="approved-meta"><small lang="ko" dir="ltr">{ko}</small><span className="approved-rating"><ApprovedCourseArt name="star"/><b>{typeof rating==="number"&&ratingCount?rating.toLocaleString(fa?"fa-IR":"en-US",{maximumFractionDigits:1}):"—"}</b>{ratingCount? <span>({formatNumber(ratingCount,locale)})</span>:null}</span></div>
        <h3 dir="auto">{title}</h3>
        {levelTag&&<span className="kf-store-level" dir="auto">{levelTag}</span>}
        {!legacyProduct&&(isNew||hidden)&&<span className="kf-card-status">{hidden?t.hidden:t.new}</span>}
        <div className="approved-price"><strong>{typeof price==="number"?formatAmount(price,locale):"—"} <small>{m.bookstore.currency}</small></strong>{discount>0&&compareAt&&<del>{formatAmount(compareAt,locale)}</del>}</div>
      </div>
    </div>
    <div className="approved-actions">
      {extraActions??<>
        {cart ? <button type="button" className="approved-add" onClick={()=>{add(cart.slug,cart.format);setAdded(true)}}><ApprovedCourseArt name="cart"/><span aria-live="polite">{added?m.bookstore.added:m.bookstore.addToCart}</span></button>
          : actionHref?<Link href={actionHref} className="approved-add"><ApprovedCourseArt name="cart"/>{actionLabel}</Link>:<button type="button" className="approved-add" disabled><ApprovedCourseArt name="cart"/>{actionLabel}</button>}
        {detail?<Link href={detail} className="approved-details">{fa?"مشاهده جزئیات":"View details"}<ApprovedCourseArt name="detailArrow"/></Link>:<button className="approved-details" type="button" disabled>{fa?"مشاهده جزئیات":"View details"}<ApprovedCourseArt name="detailArrow"/></button>}
      </>}
    </div>
  </article>;
}
