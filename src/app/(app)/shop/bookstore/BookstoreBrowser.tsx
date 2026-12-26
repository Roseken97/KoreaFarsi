"use client";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { CartLink } from "@/components/bookstore/CartLink";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import "@/components/courses/approved-course-design.css";
import { HorizontalScrollCard } from "@/components/shop/HorizontalScrollCard";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";
import { useI18n } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";
import { SHOP_LANES, matchesQuery, type ShopItem } from "@/lib/bookstore/shop-items";
export function BookstoreBrowser({ items, locale, communityHref, adminPreview=false, miniPlansSection }:{items:ShopItem[];locale:Locale;communityHref:string|null;adminPreview?:boolean;miniPlansSection?:ReactNode}) {
 const {m}=useI18n(); const t=m.bookstore.shop; const fa=locale==="fa";
 const [query,setQuery]=useState("");const q=query.trim();const searching=Boolean(q);
 const visible=useMemo(()=>items.filter(i=>matchesQuery(i,q)),[items,q]);
 const lanes=SHOP_LANES.map(l=>({...l,items:visible.filter(i=>i.tab===l.key)})).filter(l=>!searching||l.items.length>0);
 return <div className="kf-course-design">
 <header className="kf-store-header"><Link href="/home" aria-label={m.bookstore.back}><ApprovedCourseArt name="back"/></Link><strong>{t.title}</strong><CartLink/></header>
 <div className="shop-v2 store-v3 store-v4 store-v5 store-v6">
  <div className="store-intro"><div><small className="shop-ko" lang="ko">코리아파르시 상점</small><h1>{fa?"فروشگاه کوریافارسی":"KoreaFarsi Shop"}</h1><p>{fa?"مسیر یادگیریت رو کامل کن.":"Complete your learning journey."}</p></div><ApprovedCourseArt name="storeIntro" className="store-intro-art"/></div>
  {adminPreview&&<p className="text-xs text-ink-soft">{t.adminNote}</p>}
  <section className="store-announcement" aria-label={fa?"تازه‌های فروشگاه":"Store announcements"}><ApprovedCourseArt name="sakura"/><div className="store-ann-copy"><span className="store-ann-kicker">{fa?"تازه‌های فروشگاه":"What's new"}</span><h2>{fa?"در کوریافارسی چه خبره؟":"What's new at KoreaFarsi?"}</h2><p>{fa?"دوره‌ها و محصولات جدید رو اینجا پیدا کن.":"Discover new courses and learning products."}</p><a className="store-ann-cta" href="#catalog">{fa?"مشاهده محصولات":"Explore products"}<ApprovedCourseArt name="storeArrow"/></a></div></section>
  <div id="catalog" className="shop-searchbar"><ApprovedCourseArt name="search"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={fa?"دنبال چی می‌گردی؟":"What are you looking for?"} aria-label={t.search}/>{query&&<button type="button" className="shop-clear" aria-label={fa?"پاک کردن":"Clear"} onClick={()=>setQuery("")}>×</button>}</div>
  <div className="store-lanes">{searching&&lanes.length===0?<p className="shop-empty-small">{t.noResults}</p>:lanes.map(lane=><HorizontalScrollContainer key={lane.key} lane={lane.key} title={t.tabs[lane.label]}>{lane.items.length?lane.items.map(item=><HorizontalScrollCard key={item.id} title={item.title} description={item.description} image={item.image} video={item.video} price={item.price} compareAt={item.compareAt} tone={lane.key} isNew={item.isNew} hidden={item.hidden} actionLabel={item.action==="buy"?(fa?"خرید دوره":"Buy course"):item.action==="view"?(fa?"خرید کتاب":"Buy book"):t[item.action]} actionHref={item.href} detailHref={item.detailHref} locale={locale} cart={item.cart}/>):<p className="shop-empty-small kf-empty-lane">{t.laneEmpty}</p>}</HorizontalScrollContainer>)}{!searching&&miniPlansSection}</div>
  {communityHref&&<a href={communityHref} target="_blank" rel="noopener noreferrer" className="kf-community-link">{m.bookstore.community.cta} · {m.bookstore.community.title}</a>}
 </div>
 </div>;
}
