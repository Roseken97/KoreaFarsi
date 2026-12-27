"use client";
import Link from "next/link";
import type { ReactNode, CSSProperties } from "react";
import { approvedVocabPaths } from "./approved-vocab-art";
import { speakKorean } from "@/components/ai-practice/kit";
import { useI18n } from "@/lib/i18n/client";
import "./approved-vocab.css";

export function useVocabLanguage() {
  const { locale } = useI18n(); const en = locale === "en";
  return { en, t: (fa:string, eng:string) => en ? eng : fa };
}
export function VIcon({ name }: { name: keyof typeof approvedVocabPaths }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{__html:approvedVocabPaths[name]}} />;
}
export function VHead({ title, sub, back="/vocab", right }: { title:string; sub:string; back?:string; right?:ReactNode }) {
  const { t }=useVocabLanguage();
  return <header className="vr-head"><Link className="vr-circle vr-back" href={back} aria-label={t("بازگشت","Back")}><VIcon name="back"/></Link><div><h1>{title}</h1><small>{sub}</small></div>{right??<span/>}</header>;
}
export function VSound({word}: {word:string}) {
  const {t}=useVocabLanguage();
  return <button type="button" className="vr-say" onClick={()=>speakKorean(word)} aria-label={t("پخش تلفظ","Play pronunciation")}><VIcon name="say"/></button>;
}
export function VArt() { return <div className="vr-art" aria-hidden="true"><span className="vr-art-card vr-art-a" lang="ko">가</span><span className="vr-art-card vr-art-b" lang="ko">책</span><span className="vr-art-loop"><VIcon name="flip"/></span><span className="vr-art-spark">✦</span></div>; }
export function VProgressRing({pct}: {pct:number}) {return <div className="vr-ring" style={{"--vp":`${pct}%`} as CSSProperties}><b dir="ltr">{pct}%</b></div>;}
