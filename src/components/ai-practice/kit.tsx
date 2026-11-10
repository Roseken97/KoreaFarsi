"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/* Shared building blocks of the AI Hub practice pages (shadowing, listening, speaking, grammar):
   one header, banner, progress card, lesson picker and previous/next bar, so every mode looks the same. */

export type P = { size?: number; className?: string };
const Svg = ({ size = 22, className, children }: P & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {children}
  </svg>
);
export const MicG = (p: P) => <Svg {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></Svg>;
export const HeadG = (p: P) => <Svg {...p}><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /></Svg>;
export const BookG = (p: P) => <Svg {...p}><path d="M3.5 5.5C6 4.5 9 4.5 12 6.5c3-2 6-2 8.5-1v13c-2.5-1-5.5-1-8.5.5-3-1.5-6-1.5-8.5-.5z" /><path d="M12 6.5v13" /></Svg>;
export const SpeakerG = (p: P) => <Svg {...p}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M16 9a4 4 0 0 1 0 6" /></Svg>;
export const ReplayG = (p: P) => <Svg {...p}><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></Svg>;
export const PlayG = (p: P) => <Svg {...p}><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></Svg>;
export const PencilG = (p: P) => <Svg {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></Svg>;
export const CheckG = (p: P) => <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
export const CrossG = (p: P) => <Svg {...p}><path d="m6 6 12 12M18 6 6 18" /></Svg>;
export const BackG = (p: P) => <Svg {...p}><path d="m15 5-7 7 7 7" /></Svg>;
export const ChevronG = ({ left = false, ...p }: P & { left?: boolean }) => <Svg {...p}><path d={left ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} /></Svg>;
export const MoreG = (p: P) => <Svg {...p}><circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" /></Svg>;
export const BookmarkG = (p: P) => <Svg {...p}><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></Svg>;
export const BulbG = (p: P) => <Svg {...p}><path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V17h5.4v-.7c0-.8.3-1.5.9-2A6 6 0 0 0 12 3.5z" /></Svg>;
export const ChatG = (p: P) => <Svg {...p}><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" /></Svg>;

export const ROUND = "grid size-12 shrink-0 place-items-center rounded-full bg-white text-[#1e1b4b] shadow-[0_8px_20px_-12px_rgba(76,45,160,0.45)] transition active:scale-95";
export const PURPLE = "linear-gradient(135deg,#9b5cff,#6a2fd6)";
export const CARD = "rounded-[22px] bg-white shadow-[0_10px_24px_-16px_rgba(76,45,160,0.35)] ring-1 ring-[#efeaf8]";

export function PracticeHeader({ title, subtitle, Icon, back, backLabel }: { title: string; subtitle: string; Icon: (p: P) => ReactNode; back: string; backLabel: string }) {
  return (
    <header className="flex items-center gap-3">
      <Link href={back} aria-label={backLabel} className={ROUND}>
        <BackG size={22} />
      </Link>
      <div className="min-w-0 flex-1 text-center">
        <p className="flex items-center justify-center gap-2 font-display text-[22px] leading-tight font-extrabold text-[#1e1b4b]">
          <span className="text-[#8b4dff]">
            <Icon size={20} />
          </span>
          {title}
        </p>
        <p className="truncate text-[12.5px] text-[#6b6a80]">{subtitle}</p>
      </div>
      <button type="button" aria-label="bookmark" className={ROUND}>
        <BookmarkG size={20} />
      </button>
      <button type="button" aria-label="more" className={ROUND}>
        <MoreG size={20} />
      </button>
    </header>
  );
}

/** Picture on the left (end side in RTL), badge and text on the right. */
export function PracticeBanner({ title, body, image, Icon }: { title: string; body: string; image: string | null; Icon: (p: P) => ReactNode }) {
  return (
    <section className="relative h-[150px] overflow-hidden rounded-[26px] bg-[linear-gradient(120deg,#f1e9ff,#ffffff)] shadow-[0_18px_36px_-22px_rgba(76,45,160,0.5)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image ?? "/ai-hub/palace.webp"} alt="" className="absolute inset-y-0 end-0 h-full w-[46%] object-cover" />
      <span className="absolute inset-y-0 end-0 w-[46%] bg-[linear-gradient(270deg,transparent_0%,#f4eefc_100%)] rtl:bg-[linear-gradient(90deg,transparent_0%,#f4eefc_100%)]" />
      <div className="relative flex h-full items-center gap-3 ps-4 pe-5">
        <span className="grid size-20 shrink-0 place-items-center rounded-[28px] bg-white/90 text-[#6a2fd6] shadow-lg">
          <Icon size={36} />
        </span>
        <div className="min-w-0 flex-1 text-start">
          <p className="font-display text-[21px] leading-tight font-extrabold text-[#1e1b4b]">{title}</p>
          <p className="mt-1.5 text-[12.5px] leading-5 text-[#4b4a63]">{body}</p>
        </div>
      </div>
    </section>
  );
}

export function ProgressCard({ left, right, fraction }: { left: string; right: string; fraction: number }) {
  return (
    <section className={`flex items-center gap-3 px-4 py-3 ${CARD}`}>
      <span className="shrink-0 text-[13px] font-bold text-[#1e1b4b]">{left}</span>
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#ece6f9]" dir="ltr">
        <span className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#9b5cff,#6a2fd6)]" style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%` }} />
      </div>
      <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#1e1b4b]">
        {right}
        <span className="text-[#8b4dff]">
          <BookG size={18} />
        </span>
      </span>
    </section>
  );
}

/** Chips to switch between lessons of a mode (hidden when there is only one). */
export function LessonPicker({ items, activeId, base }: { items: { id: string; label: string }[]; activeId: string; base: string }) {
  if (items.length < 2) return null;
  return (
    <nav className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none]" aria-label="lessons">
      {items.map((it) => (
        <Link
          key={it.id}
          href={`${base}?lesson=${it.id}`}
          className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${it.id === activeId ? "text-white shadow-[0_10px_20px_-10px_rgba(106,47,214,0.8)]" : "bg-white text-[#1e1b4b] ring-1 ring-[#efeaf8]"}`}
          style={it.id === activeId ? { background: PURPLE } : undefined}
        >
          {it.label}
        </Link>
      ))}
    </nav>
  );
}

export function PrevNext({ onPrev, onNext, prevDisabled, nextDisabled, prev, next }: { onPrev: () => void; onNext: () => void; prevDisabled: boolean; nextDisabled: boolean; prev: string; next: string }) {
  return (
    <div className="grid grid-cols-[1fr_1.6fr] gap-3">
      <button type="button" onClick={onPrev} disabled={prevDisabled} className="flex h-14 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold text-[#1e1b4b] shadow-[0_10px_22px_-14px_rgba(76,45,160,0.4)] ring-1 ring-[#efeaf8] disabled:opacity-40">
        <ChevronG left size={18} />
        {prev}
      </button>
      <button type="button" onClick={onNext} disabled={nextDisabled} className="flex h-14 items-center justify-center gap-2 rounded-full text-[15px] font-bold text-white shadow-[0_14px_26px_-10px_rgba(106,47,214,0.8)] disabled:opacity-40" style={{ background: PURPLE }}>
        {next}
        <ChevronG size={18} />
      </button>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className={`mx-auto mt-10 max-w-md p-8 text-center text-sm text-[#6b6a80] ${CARD}`}>{text}</p>;
}

/** Reads Korean text aloud with the browser's own voice (no audio files needed). Returns false when none is available. */
export function speakKorean(text: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ko-KR";
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("ko"));
  if (voice) u.voice = voice;
  u.rate = 0.9;
  synth.speak(u);
  return true;
}

/** Shown while the built-in sample content stands in for real lessons. */
export function DemoNote({ locale }: { locale: string }) {
  return (
    <p className="rounded-2xl bg-[#fff4d6] px-4 py-2 text-center text-[12.5px] font-semibold text-[#8a6100]">
      {locale === "en" ? "Sample content: real lessons appear here once they are published." : "محتوای نمونه: بعد از انتشار درس‌ها از پنل ادمین، محتوای واقعی اینجا نمایش داده می‌شود."}
    </p>
  );
}
