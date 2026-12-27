"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { WordListItem } from "@/lib/vocab/types";
import { VocabScreen } from "./ui";
import { VHead, VIcon, VSound, useVocabLanguage } from "./ApprovedVocabUI";

const FILTERS=[["all","همه","All"],["new","جدید","New"],["scheduled","در برنامه","Scheduled"],["mastered","تسلط","Mastered"],["saved","ذخیره‌شده","Saved"]] as const;
type F=typeof FILTERS[number][0];
export function VocabWords({words,signedIn,initial}: {words:WordListItem[];signedIn:boolean;initial:string|null}) {
  const {t,en}=useVocabLanguage(); const [q,setQ]=useState("");const [f,setF]=useState<F>(FILTERS.find(x=>x[0]===initial)?.[0]??"all");
  const shown=useMemo(()=>{const s=q.trim().toLowerCase();return words.filter(w=>(f==="all"||f==="new"&&w.isNew||f==="scheduled"&&!w.isNew&&w.box<3||f==="mastered"&&w.box>=3||f==="saved"&&w.starred)&&(!s||w.ko.includes(s)||w.fa.toLowerCase().includes(s)))},[words,q,f]);
  const groups=useMemo(()=>{const m=new Map<string,WordListItem[]>();for(const w of shown){const key=[w.course,w.lesson].filter(Boolean).join(" › ");m.set(key,[...(m.get(key)??[]),w])}return [...m]},[shown]);
  return <VocabScreen>
    <VHead title={t("همهٔ واژگان","All vocabulary")} sub={`${words.length} ${t("واژه","words")}`}/>
    {!signedIn?<p className="vr-card vr-center">{t("برای دیدن لغت‌ها وارد حساب شو.","Sign in to view your vocabulary.")}</p>:<>
      <label className="vr-search"><VIcon name="search"/><input value={q} onChange={e=>setQ(e.target.value)} dir="auto" placeholder={t("جستجوی واژه یا معنی…","Search word or meaning…")}/></label>
      <div className="vr-tabs">{FILTERS.map(([key,fa,eng])=><button type="button" key={key} aria-pressed={f===key} onClick={()=>setF(key)}>{t(fa,eng)}</button>)}</div>
      {groups.length===0&&<p className="vr-card vr-center">{t("واژه‌ای پیدا نشد.","No words found.")}</p>}
      {groups.map(([group,list])=><section key={group}><p className="vr-group" dir="auto">{group}</p>{list.map(w=><article key={w.id} className="vr-wordrow">
        <div className="vr-wtop"><div><Link href={`/vocab/word/${w.id}`} className="vr-wordtext" lang="ko">{w.ko}</Link><VSound word={w.ko}/></div>{w.pronunciation&&<span className="vr-pron" lang="ko">{w.pronunciation}</span>}</div>
        <div className="vr-wbottom"><div className="vr-badges">{w.isNew?<span className="vr-tag">{t("جدید","New")}</span>:<span className="vr-dots" aria-label={`${t("سطح","Level")} ${w.box}`}>{[1,2,3,4,5].map(i=><i key={i} className={i<=w.box?"on":""}/>)}</span>}{w.starred&&<span className="vr-bookmark">★</span>}{w.pos&&<span lang="ko" className="vr-pron">{w.pos}</span>}</div><Link href={`/vocab/word/${w.id}`} className="vr-meaning" dir={en?"ltr":"rtl"}>{w.fa}</Link></div>
      </article>)}</section>)}
    </>}
  </VocabScreen>
}
