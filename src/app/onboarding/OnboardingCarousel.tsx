"use client";

import { CoverMedia } from "@/components/media/CoverMedia";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ONBOARDING_SCENES } from "@/components/illustrations/OnboardingArt";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/config";
import { markOnboarded } from "@/lib/onboarding";
import type { OnboardingSlide, SlideColor } from "@/lib/onboarding-slides/types";
import { APPROVED_SCENES_FA, APPROVED_SCENES_EN } from "@/components/auth/approved-onboarding-art";
import "@/components/auth/approved-auth.css";
import "@/components/auth/approved-onboarding.css";

// Exact palette from the approved carousel. Each tuple is tint, base, accent, button, glow, dark.
const PALETTE: Record<SlideColor, readonly [string,string,string,string,string,string]> = {
  peach: ["#fff0dc","#f6caa1","#ab513b","#bd654d","#f1c5da","#7b392b"],
  sky: ["#e8efff","#acc5f2","#4058aa","#4b6bc4","#b9e4e8","#293e87"],
  lavender: ["#f1e8ff","#c7adeb","#7142aa","#8459c6","#e5c1ec","#4f287e"],
  rose: ["#ffe9e9","#f4b2bb","#a63e5a","#b84e69","#f0c0d7","#7c2347"],
  mint: ["#d9f6ee","#aaeedd","#1f7a66","#329783","#c2f0e2","#16624e"],
};
const SCENE_NAMES = [""," library"," robot"," culture"] as const;

/** The visible artwork is the literal approved, responsive composition; live admin media remains supported. */
export function OnboardingCarousel({ slides }: { slides: OnboardingSlide[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { m, locale } = useI18n();
  const fa = locale !== "en";
  const t = m.onboarding;
  const [index, setIndex] = useState(0);
  const pointer = useRef<{x:number;y:number} | null>(null);
  const slide = slides[index];
  if (!slide) return null;
  const isLast = index === slides.length - 1;
  const [tint,base,accent,button,glow,dark] = PALETTE[slide.color] ?? PALETTE.peach;
  const advance = slides.length === 4 ? [50,66,82,100][index] : 50+50*index/Math.max(1,slides.length-1);
  const properties = {
    "--tint":tint,"--base":base,"--accent":accent,"--button":button,"--glow":glow,"--dark":dark,"--advance":advance+"%"
  } as CSSProperties;
  const artwork = slide.approvedArtwork;
  const approved = typeof artwork === "number" && artwork >= 0 && artwork < 4 && !slide.image && !slide.video;
  const visual = approved ? (fa ? APPROVED_SCENES_FA : APPROVED_SCENES_EN)[artwork] : undefined;
  const Fallback = ONBOARDING_SCENES[index % ONBOARDING_SCENES.length];
  const goTo = (i: number) => setIndex(Math.max(0,Math.min(slides.length-1,i)));
  function leave(path: string) {
    markOnboarded();
    const next = searchParams.get("next");
    const target = path === "/auth/login" && next ? `${path}?next=${encodeURIComponent(next)}` : path;
    router.replace(target);
  }
  function down(e: PointerEvent<HTMLElement>) {
    pointer.current = { x:e.clientX, y:e.clientY };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* browser may not support capture */ }
  }
  function up(e: PointerEvent<HTMLElement>) {
    const start = pointer.current; pointer.current = null;
    if (!start) return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.2) goTo(index + (fa ? (dx>0?1:-1) : (dx<0?1:-1)));
  }
  return <main className="kf-onboarding-exact" lang={locale} dir={fa ? "rtl":"ltr"} style={properties}
    onKeyDown={e=>{ if(e.key==="ArrowLeft") {e.preventDefault();goTo(index+(fa?1:-1));} if(e.key==="ArrowRight") {e.preventDefault();goTo(index+(fa?-1:1));} }}>
    <div className="wash"/><div className="ring"/><div className="ring2"/>
    <header className="header"><button className="skip" type="button" hidden={isLast} onClick={()=>leave("/auth/login")}>{t.skip}</button></header>
    <section key={slide.key} className="scene animate" tabIndex={0} aria-roledescription="carousel" aria-label={fmt(t.slideLabel,{n:index+1,total:slides.length})}
      onPointerDown={down} onPointerUp={up} onPointerCancel={()=>{pointer.current=null;}}>
      <div className="headline">
        {slide.badge && <span className="badge" lang="ko" dir="ltr">{slide.badge}</span>}
        <h1>{slide.title}{slide.accent && <> <span>{slide.accent}</span></>}</h1>
        {slide.body && <p>{slide.body}</p>}
      </div>
      <div className="art-stage"><span className="art-caption" lang="ko">{slide.badge}</span>
        {visual !== undefined ? <div className={"scene-art"+SCENE_NAMES[artwork!]} aria-hidden="true" dangerouslySetInnerHTML={{__html:visual}}/> :
          <div className="scene-art" aria-hidden="true">{slide.image || slide.video ?
            <CoverMedia image={slide.image} video={slide.video} priority={index===0} sizes="(min-width:440px) 390px, 100vw" className="object-contain"/> :
            <Fallback base={base} className="size-full object-contain"/>}</div>}
      </div>
    </section>
    <div className="pager" role="tablist" aria-label={fa?"اسلایدهای معرفی":"Introduction slides"}>{slides.map((s,i)=><button key={s.key} type="button" role="tab" aria-selected={i===index} aria-label={fmt(t.slideLabel,{n:i+1,total:slides.length})} onClick={()=>goTo(i)}/>)}</div>
    <div className="footer">
      <button type="button" className="next" onClick={()=>isLast?leave("/auth/signup"):goTo(index+1)}><span className="next-text"><span>{isLast?t.getStarted:t.next}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7"/></svg></span></button>
      <p className="account">{t.haveAccount} <button type="button" onClick={()=>leave("/auth/login")}>{fa?"وارد شو":t.loginLink}</button></p>
    </div>
  </main>;
}
