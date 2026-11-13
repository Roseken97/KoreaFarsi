"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { speakKorean } from "@/components/ai-practice/kit";

/* The vocabulary review's look (reference: soft lavender glass, white rounded cards, purple gradient actions). */

export const GLASS = "rounded-[28px] bg-white/95 ring-1 ring-white shadow-[0_18px_40px_-26px_rgba(76,52,170,0.55)] backdrop-blur-md";
export const TILE = "rounded-[22px] bg-white/92 ring-1 ring-[#ece8fb] shadow-[0_10px_24px_-18px_rgba(76,52,170,0.5)]";
export const GRAD = "bg-[linear-gradient(135deg,#8b5cf6,#6d28d9)]";
export const INK = "text-[#1e1b4b]";
export const SOFT = "text-[#6b6a80]";

type P = { size?: number; className?: string };
const Svg = ({ size = 22, className, children }: P & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {children}
  </svg>
);
export const I = {
  close: (p: P) => <Svg {...p}><path d="m6 6 12 12M18 6 6 18" /></Svg>,
  back: (p: P) => <Svg {...p}><path d="m9 6 6 6-6 6" /></Svg>,
  next: (p: P) => <Svg {...p}><path d="m15 6-6 6 6 6" /></Svg>,
  speaker: (p: P) => <Svg {...p}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /></Svg>,
  play: (p: P) => <Svg {...p}><path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none" /></Svg>,
  calendar: (p: P) => <Svg {...p}><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3.5v3M16 3.5v3M4 10h16M9 14l2 2 4-4" /></Svg>,
  star: ({ filled, ...p }: P & { filled?: boolean }) => <Svg {...p}><path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" fill={filled ? "currentColor" : "none"} /></Svg>,
  bookmark: ({ filled, ...p }: P & { filled?: boolean }) => <Svg {...p}><path d="M7 4h10v16l-5-3.5L7 20z" fill={filled ? "currentColor" : "none"} /></Svg>,
  layers: (p: P) => <Svg {...p}><path d="m12 4 8 4-8 4-8-4z" /><path d="m4 12 8 4 8-4M4 16l8 4 8-4" /></Svg>,
  flip: (p: P) => <Svg {...p}><path d="M19 8a7.5 7.5 0 0 0-13.5-1.5M5 4v3.5h3.5M5 16a7.5 7.5 0 0 0 13.5 1.5M19 20v-3.5h-3.5" /></Svg>,
  check: (p: P) => <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>,
  pencil: (p: P) => <Svg {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></Svg>,
  eraser: (p: P) => <Svg {...p}><path d="m14 4 6 6-9 9H6l-3-3z" /><path d="m9 9 6 6M11 19h9" /></Svg>,
  undo: (p: P) => <Svg {...p}><path d="M8 7 4 11l4 4" /><path d="M4 11h10a5 5 0 0 1 0 10h-2" /></Svg>,
  eye: (p: P) => <Svg {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></Svg>,
  book: (p: P) => <Svg {...p}><path d="M3.5 5.5C6 4.5 9 4.5 12 6.5c3-2 6-2 8.5-1v13c-2.5-1-5.5-1-8.5.5-3-1.5-6-1.5-8.5-.5z" /><path d="M12 6.5v13" /></Svg>,
  link: (p: P) => <Svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Svg>,
  quote: (p: P) => <Svg {...p}><path d="M10 7H6a1 1 0 0 0-1 1v4h4v2a3 3 0 0 1-3 3M19 7h-4a1 1 0 0 0-1 1v4h4v2a3 3 0 0 1-3 3" /></Svg>,
  bulb: (p: P) => <Svg {...p}><path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V17h5.4v-.7c0-.8.3-1.5.9-2A6 6 0 0 0 12 3.5z" /></Svg>,
  target: (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></Svg>,
  wrong: (p: P) => <Svg {...p}><path d="m8 8 8 8M16 8l-8 8" /></Svg>,
  search: (p: P) => <Svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></Svg>,
  chart: (p: P) => <Svg {...p}><path d="M6 18v-5M12 18V8M18 18v-9" strokeWidth={2.6} /></Svg>,
  chat: (p: P) => <Svg {...p}><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" /></Svg>,
};

/** Page background (reference top row): deep indigo at the top fading into soft lavender, edge to edge under the app shell. */
export function VocabScreen({ children }: { children: ReactNode }) {
  return (
    <div dir="rtl" className="-mx-4 -mt-6 min-h-dvh bg-[linear-gradient(180deg,#2a2850_0%,#3f3c74_16%,#6e69a6_36%,#b3aed6_58%,#dedaf0_78%,#efecf8_100%)] px-4 pt-5 pb-32">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">{children}</div>
    </div>
  );
}

export function Say({ text, size = 40, className = "" }: { text: string; size?: number; className?: string }) {
  return (
    <button type="button" aria-label="شنیدن" onClick={() => speakKorean(text)} style={{ width: size, height: size }} className={`grid shrink-0 place-items-center rounded-full bg-[#ede9fe] text-[#7c3aed] transition active:scale-90 ${className}`}>
      <I.speaker size={Math.round(size * 0.48)} />
    </button>
  );
}

/** Round button: frosted glass on the dark top of the screen (default), or white lower down ("light"). */
export function RoundBtn({ href, onClick, label, children, tone = "glass" }: { href?: string; onClick?: () => void; label: string; children: ReactNode; tone?: "glass" | "light" }) {
  const cls = `grid size-11 shrink-0 place-items-center rounded-full transition active:scale-95 ${tone === "glass" ? "bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-md" : "bg-white/90 text-[#1e1b4b] shadow-[0_8px_20px_-12px_rgba(76,52,170,0.5)] ring-1 ring-white"}`;
  return href ? (
    <Link href={href} aria-label={label} className={cls}>{children}</Link>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} className={cls}>{children}</button>
  );
}

/** Top of an exercise: close, title, "n از N" and the progress bar. */
export function SessionBar({ title, n, total, onClose }: { title: string; n: number; total: number; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <span className="size-11" />
        <p className="flex-1 text-center font-display text-[20px] font-extrabold text-white">{title}</p>
        <RoundBtn onClick={onClose} label="بستن"><I.close size={20} /></RoundBtn>
      </div>
      <div className="flex items-center gap-3 px-1">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/20">
          <span className={`block h-full rounded-full ${GRAD} transition-all duration-500`} style={{ width: `${Math.max(4, (n / Math.max(1, total)) * 100)}%` }} />
        </span>
        <span className="text-[13px] font-semibold tabular-nums text-white/90">{n.toLocaleString("fa-IR")} از {total.toLocaleString("fa-IR")}</span>
      </div>
    </div>
  );
}

export function PrimaryBtn({ children, onClick, disabled, className = "" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-bold text-white shadow-[0_14px_28px_-14px_rgba(109,40,217,0.9)] transition active:scale-[0.98] disabled:opacity-40 ${GRAD} ${className}`}>
      {children}
    </button>
  );
}

/** A circle that fills with a percentage. */
export function Ring({ pct, size = 76, stroke = 8, color = "#8b5cf6", track = "#e7e2f8", children }: { pct: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, pct / 100)))} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  );
}

/** The picture of a word: its own photo if the admin added one, otherwise the blossom-and-campus illustration. */
export function WordPicture({ src, className = "" }: { src?: string; className?: string }) {
  return (
    <span className={`relative block overflow-hidden rounded-[20px] bg-[linear-gradient(160deg,#f3e8ff,#e0e7ff)] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src || "/vocab/seoul-blossom.webp"} alt="" className="absolute inset-0 size-full object-cover" />
    </span>
  );
}

export const fa = (n: number) => n.toLocaleString("fa-IR");
