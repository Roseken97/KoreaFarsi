"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { HubData } from "@/lib/vocab/types";
import { VocabScreen } from "./ui";
import { VArt, VHead, VIcon, VProgressRing, useVocabLanguage } from "./ApprovedVocabUI";
import type { approvedVocabPaths } from "./approved-vocab-art";

export function VocabHub({data}: {data:HubData}) {
  const {t}=useVocabLanguage(); const pct=data.total?Math.round(data.mastered/data.total*100):0;
  return <VocabScreen>
    <VHead title={t("مرور واژگان","Vocabulary review")} sub="어휘 복습" back="/home" right={<Link className="vr-circle" href="/planner" aria-label={t("برنامه‌ریز","Planner")}><VIcon name="calendar"/></Link>}/>
    <section className="vr-hero"><div className="vr-hero-copy"><small lang="ko">어휘 복습</small><h2>{t("واژه‌ها رو مرور کن","Review your vocabulary")}</h2><p>{t("واژه‌های درس‌های تکمیل‌شده رو تمرین کن.","Practise words from completed lessons.")}</p></div><VArt/></section>
    {!data.signedIn ? <section className="vr-card vr-center"><p>{t("برای مرور لغات وارد حساب شو.","Sign in to review your vocabulary.")}</p><Link className="vr-primary" href="/auth/login?next=%2Fvocab">{t("ورود","Sign in")}</Link></section> : <>
      <section className="vr-card vr-progress"><VProgressRing pct={pct}/><div className="vr-pcopy"><b>{t("پیشرفت مرور","Review progress")}</b><p>{data.mastered} {t("از","of")} {data.total} {t("واژه در حافظهٔ بلندمدت","words mastered")}</p></div></section>
      {data.total===0&&<p className="vr-card vr-center">{t("وقتی درسی را تمام کنی، واژه‌هاش اینجا برای مرور میان.","Words from completed lessons appear here.")}</p>}
      <div className="vr-grid">
        <Tile href="/vocab/review?mode=today" icon="play" title={t("مرور امروز","Today")} count={data.due} color="#bd78a3" tint="#f9e3f0"/>
        <Tile href="/vocab/words?filter=scheduled" icon="calendar" title={t("مرور برنامه‌ریزی‌شده","Scheduled")} count={data.scheduled} color="#a184cf" tint="#eee4fa"/>
        <Tile href="/vocab/review?mode=hard" icon="star" title={t("واژه‌های دشوار","Difficult words")} count={data.hard} color="#c89b56" tint="#fff0d9"/>
        <Tile href="/vocab/review?mode=saved" icon="book" title={t("واژه‌های ذخیره‌شده","Saved words")} count={data.saved} color="#83a0cb" tint="#e5eefb"/>
      </div>
      <Link href="/vocab/words" className="vr-row"><span className="vr-tile-icon" style={{"--vc":"#78a9a0","--vt":"#e2f5ee"} as CSSProperties}><VIcon name="layers"/></span><div><b>{t("همهٔ واژگان","All vocabulary")}</b><small>{t("فهرست واژه‌ها و جزئیات","Word list and details")}</small></div><span className="vr-chevron"><VIcon name="next"/></span></Link>
    </>}
  </VocabScreen>
}
function Tile({href,icon,title,count,color,tint}: {href:string;icon:keyof typeof approvedVocabPaths;title:string;count:number;color:string;tint:string}) {
  const {t}=useVocabLanguage();
  return <Link href={count===0?"#":href} aria-disabled={count===0} onClick={e=>{if(count===0)e.preventDefault()}} className="vr-tile" style={{"--vc":color,"--vt":tint} as CSSProperties}><span className="vr-tile-icon"><VIcon name={icon}/></span><b>{title}</b><small>{count} {t("واژه","words")}</small></Link>;
}
