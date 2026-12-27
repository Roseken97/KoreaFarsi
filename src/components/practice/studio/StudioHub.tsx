"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { CheckIcon, LockIcon, PencilIcon } from "@/components/icons";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { BackArrow, roundButton } from "../ui";
import { STAGE_ART, STAGE_INFO, StagedTheme } from "./hub-theme";
import "./hub.css";

const stageTone = [
  { accent: "#226f77", tint: "#ddf7f1", mesh: "linear-gradient(145deg,#e4fff5,#93d8d3)", card: "radial-gradient(ellipse at 18% 0%,#fafffa90,transparent 58%),radial-gradient(ellipse at 95% 12%,#c9e8ff90,transparent 55%),linear-gradient(135deg,#e6fbf4,#b8e3d8)" },
  { accent: "#70449f", tint: "#eee7fa", mesh: "linear-gradient(145deg,#f8ebff,#b69be9)", card: "radial-gradient(ellipse at 0% 6%,#fff5ffb0,transparent 55%),radial-gradient(ellipse at 94% 85%,#b5baff88,transparent 64%),linear-gradient(135deg,#f1e7fa,#d5b6ed)" },
  { accent: "#a84d69", tint: "#fae5eb", mesh: "linear-gradient(145deg,#fff3d4,#f2a5bb)", card: "radial-gradient(ellipse at 0% 10%,#fff8ebbb,transparent 63%),radial-gradient(ellipse at 100% 0%,#ffd1bd90,transparent 60%),linear-gradient(135deg,#ffece0,#f6c5d6)" },
] as const;

function Forward({locked=false}:{locked?:boolean}) {
  return locked ? <LockIcon width={15} height={15}/> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>;
}

/** Same access, scores, threshold and links; compact timeline presentation. */
export function StudioHub({ base, backHref, best, pass, signedIn, manualHref = null, manualCount = 0, nextHref = null, legacyHref = null }: { base: string; backHref: string; best: (number | null)[]; pass: number; signedIn: boolean; letters: string[]; manualHref?: string | null; manualCount?: number; nextHref?: string | null; legacyHref?:string|null }) {
  const { locale } = useI18n();
  const fa = locale !== "en";
  const nf = (n: number) => formatNumber(n, locale);
  const open = (i: number) => !signedIn || i === 0 || (best[i - 1] ?? -1) >= pass;
  const nextStage = [0, 1, 2].find((i) => open(i) && (best[i] ?? -1) < pass) ?? 2;
  const completed = STAGE_INFO.filter((_,i)=>(best[i]??-1)>=pass).length;

  return (
    <StagedTheme>
      <div className="kf-studio-hub-screen -mx-4 -mt-6 min-h-dvh overflow-hidden px-4 pt-5 text-ink -mb-32 pb-10"><div className="mx-auto w-full max-w-md">
        <div className="kf-studio-hub-hub kf-studio-hub-game">
          <header className="kf-studio-hub-heading">
            <Link href={backHref} aria-label={fa ? "بازگشت" : "Back"} className={roundButton}><BackArrow /></Link>
            <div className="kf-studio-hub-title"><h1>{fa?"تمرین‌ها":"Practice"}</h1><span lang="ko" dir="ltr">연습</span></div>
            <span className="kf-studio-hub-heading-spacer" aria-hidden="true"/>
          </header>
          <div className="kf-studio-hub-path-head">
            <div><h2>{fa?"مسیر تمرین":"Practice path"}</h2><p>{fa?"سه مرحله، از مرور تا ارزیابی.":"Three stages, from review to assessment."}</p></div>
            <div className="kf-studio-hub-progress" aria-label={fa?`${nf(completed)} از ${nf(3)} مرحله تکمیل شده`:`${completed} of 3 stages completed`}>
              <strong dir="ltr">{nf(completed)} / {nf(3)}</strong>
              <span className="kf-studio-hub-segments" aria-hidden="true">{stageTone.map((tone,i)=><i key={i} style={{background:(best[i]??-1)>=pass?tone.accent:"#e6e5ec"}}/>)}</span>
            </div>
          </div>
          <ol className="kf-studio-hub-timeline" aria-label={fa?"مراحل تمرین":"Practice stages"}>
            {STAGE_INFO.map((s, i) => {
              const Art = STAGE_ART[i];
              const isOpen = open(i);
              const score = best[i];
              const passed=score!==null&&score!==undefined&&score>=pass;
              const active=isOpen&&!passed&&i===nextStage;
              const [title, sub] = fa ? s.fa : s.en;
              const tone=stageTone[i];
              const style={"--step-accent":tone.accent,"--step-tint":tone.tint,"--step-mesh":tone.mesh,"--step-card":tone.card} as CSSProperties;
              const card = (
                <div className={`kf-studio-hub-stage-card${isOpen?"":" is-locked"}${active?" is-active":""}`}>
                  <span className="kf-studio-hub-art" aria-hidden="true"><span className="kf-studio-hub-art-orbit"/><Art className="kf-studio-hub-art-svg"/><svg className="kf-studio-hub-art-glint" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0 9.9 6.1 16 8 9.9 9.9 8 16 6.1 9.9 0 8 6.1 6.1Z"/></svg></span>
                  <div className="kf-studio-hub-stage-copy">
                    <div className="kf-studio-hub-stage-meta"><span className="kf-studio-hub-stage-tag">{fa?`مرحله ${nf(s.n)}`:`Stage ${s.n}`}</span></div>
                    <h3>{title}</h3>
                    <p>{sub}</p>
                    {score!==null&&score!==undefined?<span className="kf-studio-hub-score">{passed&&<CheckIcon width={13} height={13}/>} {fa?"بهترین نمره":"Best"}: <bdi dir="ltr">{nf(score)}٪</bdi></span>:null}
                  </div>
                  <span className="kf-studio-hub-card-arrow" aria-hidden="true"><Forward locked={!isOpen}/></span>
                </div>
              );
              return <li key={s.n} className={`kf-studio-hub-stage-row${!isOpen?" is-locked":""}${passed?" is-passed":""}${active?" is-active":""}`} style={style}>
                <span className="kf-studio-hub-timeline-node" aria-hidden="true">{passed?<CheckIcon width={12} height={12}/>:<span/>}</span>
                {isOpen?<Link href={`${base}?stage=${s.n}`} className="kf-studio-hub-stage-link" aria-current={active?"step":undefined}>{card}</Link>:<div aria-disabled="true" title={fa?`اول مرحله‌ی ${nf(s.n-1)} را با نمره‌ی ${nf(pass)}٪ قبول شو`:`Pass stage ${s.n-1} with ${pass}% first`}>{card}</div>}
              </li>;
            })}
          </ol>
          <div className="kf-studio-hub-hub-actions">
            <Link href={`${base}?stage=${nextStage+1}`} className="kf-studio-hub-main-cta">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>
              {best.some(b=>b!==null)?(fa?"ادامه‌ی تمرین‌ها":"Continue"):(fa?"شروع تمرین‌ها":"Start practising")}
            </Link>
            {nextHref&&<Link href={nextHref} className="kf-studio-hub-secondary-cta">{fa?"درس بعد":"Next lesson"}<Forward/></Link>}
          </div>
          <p className="kf-studio-hub-note">{signedIn?(fa?`هر مرحله با نمره‌ی ${nf(pass)}٪ مرحله‌ی بعد را باز می‌کند. سؤال‌ها از بانک تأییدشده و متناسب با نیاز مرور انتخاب می‌شوند.`:`Each stage opens the next at ${pass}%. Questions come from the approved bank, adjusted to review needs.`):(fa?"برای ذخیره‌ی پیشرفت وارد حساب شو.":"Sign in to save your progress.")}</p>
          {legacyHref&&<Link href={legacyHref} className="kf-studio-hub-secondary-cta" style={{marginTop:12}}>{fa?"تمرین‌های قبلی":"Previous practice exercises"}</Link>}
          {manualHref&&<section className="kf-studio-hub-manual">
            <h2>{fa?"تمرین‌های دستی":"Hand-written exercises"}</h2>
            <Link href={manualHref} className="kf-studio-hub-manual-card"><span className="kf-studio-hub-manual-art"><PencilIcon width={24} height={24}/></span><div className="kf-studio-hub-stage-copy"><h3>{fa?"تمرین‌های این درس":"This lesson’s exercises"}</h3><p>{fa?`${nf(manualCount)} تمرین ثابت، به ترتیب`:`${manualCount} set exercises, in order`}</p></div><span className="kf-studio-hub-card-arrow"><Forward/></span></Link>
          </section>}
        </div>
      </div></div>
    </StagedTheme>
  );
}
