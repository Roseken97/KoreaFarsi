import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Kind, Skill } from "@/lib/practice/studio/types";

export type Text = (fa: string, en: string) => string;
export const phaseNames = [["آماده‌سازی و مرور", "Warm-up and review"], ["تمرین کاربردی", "Applied practice"], ["چالش و ارزیابی", "Challenge and assessment"]] as const;
const skillNames: Record<Skill, readonly [string, string]> = {
  hangul: ["الفبا", "Alphabet"], vocabulary: ["واژگان", "Vocabulary"], listening: ["شنیدار", "Listening"], grammar: ["گرامر", "Grammar"], reading: ["درک مطلب", "Reading"], writing: ["نوشتار", "Writing"], speaking: ["مکالمه", "Speaking"],
};
export const skillTitle = (skill: Skill, L: Text) => L(...skillNames[skill]);
export const skillOf = (skill: Skill, kind: Kind) => kind === "match" ? "match" : kind === "order" ? "order" : ({ hangul: "alphabet", vocabulary: "vocab", listening: "listen", grammar: "grammar", reading: "read", writing: "write", speaking: "speak" }[skill]);
const skillIcons: Record<string, string> = { match:"combine", alphabet:"intro", vocab:"intro", listen:"listen", grammar:"combine", order:"combine", read:"intro", write:"write", speak:"speak" };
export function SkillChip({skill, kind, L}: {skill: Skill; kind: Kind; L: Text}) {
  const theme = skillOf(skill, kind);
  return <span className="mode-chip"><Image src={`/practice/lesson-${skillIcons[theme]}.webp`} width={21} height={21} alt=""/>{kind === "match" ? L("تطبیق", "Matching") : kind === "order" ? L("جمله‌سازی", "Sentence building") : skillTitle(skill, L)}</span>;
}
const icons: Record<string, ReactNode> = {
  back: <path d="m9 6 6 6-6 6"/>, close: <path d="m6 6 12 12M18 6 6 18"/>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01"/></>,
  sound: <><path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor" stroke="none"/><path d="M15 8a6 6 0 0 1 0 8m2.8-11a10 10 0 0 1 0 14"/></>,
  slow: <path d="M5 15h13C18 8 13 5 8 8c-2 2-3 5-3 7Zm0 0-2 2m4-2v2m8-2v2m3-4h2a2 2 0 1 0 0-4h-1"/>,
  check: <path d="m5 12 4 4L19 6"/>, arrow: <path d="M18 12H6m5 5-5-5 5-5"/>, reset: <path d="M4 10a8 8 0 1 1 0 5M4 6v5h5"/>, book: <path d="M3 5c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2V5Z M12 7v14"/>,
};
export function Icon({name,size=18}: {name: keyof typeof icons; size?: number}) {return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>}
export function Ko({children}: {children: ReactNode}) {return <span lang="ko" dir="ltr" className="ko">{children}</span>}
export function KoreanOrText({text}: {text:string}) {return /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u.test(text) ? <Ko>{text}</Ko> : <span dir="auto">{text}</span>}
const heights = [9,15,28,20,36,14,30,22,10,32,20,34,15,24,10,18];
export function Waves(){return <div className="waves" aria-hidden="true">{heights.map((height,i)=><i key={i} style={{"--h":`${height}px`,"--d":`${i*.04}s`} as CSSProperties}/>)}</div>}
