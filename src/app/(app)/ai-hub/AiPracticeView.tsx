"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { HubBot } from "@/components/ai-hub/bot/HubBot";
import type { BotReaction } from "@/components/ai-hub/bot/engine";
import { LogoMark } from "@/components/brand/Logo";
import { AccountIcon, BellIcon, GuideIcon, HomeIcon, LibraryIcon, SparkleIcon, VideoIcon } from "@/components/icons";
import { useI18n } from "@/lib/i18n/client";

type ModeKey = "chat" | "grammar" | "shadow" | "speak" | "listen";

/** The robot's move when the learner points at each mode. */
const MODE_MOVES: Record<ModeKey, BotReaction> = {
  chat: "hop",
  speak: "nod",
  listen: "look",
  shadow: "wave",
  grammar: "wink",
};

const COPY = {
  fa: {
    chat: ["چت هوشمند", "گفت‌وگو و پرسش آزاد"],
    grammar: ["گرامر", "آموزش، توضیح و تمرین قواعد"],
    shadow: ["شدوینگ", "تکرار و تقلید از گفتار طبیعی"],
    speak: ["مکالمه", "تمرین مکالمه در موقعیت‌های واقعی"],
    listen: ["شنیداری", "تقویت مهارت شنیداری"],
    nav: { home: "خانه", courses: "دروس", library: "کتابخانه", me: "من", profile: "حساب من" },
  },
  en: {
    chat: ["Smart chat", "Open conversation and questions"],
    grammar: ["Grammar", "Lessons, explanations and practice"],
    shadow: ["Shadowing", "Repeat and mimic natural speech"],
    speak: ["Conversation", "Practise real-life conversations"],
    listen: ["Listening", "Build your listening skills"],
    nav: { home: "Home", courses: "Lessons", library: "Library", me: "Me", profile: "My account" },
  },
} as const;

/** Each card's colour theme, from the app's palette: soft tinted surface, deep title, solid arrow button, faint wave. */
const THEME: Record<ModeKey, { bg: string; title: string; btn: string; tile: string; wave: string }> = {
  chat: { bg: "bg-gradient-to-l from-blush-soft via-[#fdeef4] to-surface", title: "text-blush", btn: "bg-blush", tile: "bg-white/80", wave: "#c84b60" },
  grammar: { bg: "bg-gradient-to-b from-sky-soft to-surface", title: "text-sky-deep", btn: "bg-sky-deep", tile: "bg-white/80", wave: "#7690ea" },
  shadow: { bg: "bg-gradient-to-b from-teal-mist to-surface", title: "text-teal-deep", btn: "bg-teal", tile: "bg-white/80", wave: "#2a9c82" },
  speak: { bg: "bg-gradient-to-b from-indigo-soft to-surface", title: "text-indigo-deep", btn: "bg-indigo-deep", tile: "bg-white/80", wave: "#ae8ad2" },
  listen: { bg: "bg-gradient-to-b from-coral-soft to-surface", title: "text-coral-deep", btn: "bg-coral", tile: "bg-white/80", wave: "#f46a45" },
};

/**
 * AI Hub: the robot stands on the water of a night-Seoul scene (Namsan tower left, the palace right) under the brand
 * header and title. Below it, on the app's cream page, the practice modes as the app's usual soft cards, each in its own
 * colour: a wide "smart chat" card, then grammar / shadowing / conversation / listening (2×2). The page has its own tab
 * bar with AI Hub raised in the middle. Each mode's page lives under /ai-hub/<key>.
 */
export function AiPracticeView({ unread = false }: { unread?: boolean }) {
  const { m, locale } = useI18n();
  const en = locale === "en";
  const c = en ? COPY.en : COPY.fa;
  const t = m.aiPractice;
  const [cue, setCue] = useState<{ key: ModeKey; id: number } | null>(null);
  const point = (key: ModeKey) => setCue((prev) => (prev?.key === key ? prev : { key, id: (prev?.id ?? 0) + 1 }));

  return (
    <div className="relative mx-auto w-full max-w-2xl pb-28">
      {/* Night scene: the sky colour of the picture fills above it; the picture sits behind the robot's feet. */}
      <section className="relative overflow-hidden bg-[linear-gradient(to_bottom,#000731,#000638_45%,#0a0c5c)] pb-10">
        <Image
          src="/ai-hub/seoul-night.webp"
          width={1400}
          height={700}
          unoptimized
          loading="eager"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-[150px] left-1/2 w-[160%] max-w-none -translate-x-1/2 select-none sm:top-[120px] sm:w-[120%]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-cream" />

        <header className="relative z-10 flex items-center justify-between px-4 pt-5" dir="ltr">
          <span className="flex items-center gap-2">
            <LogoMark size={36} />
            <span className="flex flex-col leading-tight text-white">
              <span className="text-[15px] font-bold">
                KoreaFarsi<sup className="text-[8px]">®</sup>
              </span>
              <span className="text-[11px] text-white/70">{t.hub.brand}</span>
            </span>
          </span>
          <div className="flex items-center gap-2">
            <GlassButton href="/account/help/guide" label={m.guide.helpRow.title}>
              <GuideIcon width={19} height={19} />
            </GlassButton>
            <GlassButton href="/notifications" label={t.hub.notifications}>
              <BellIcon width={19} height={19} />
              {unread && <span className="absolute top-2 right-2 size-2 rounded-full bg-[#ff5fb8] shadow-[0_0_6px_#ff5fb8]" />}
            </GlassButton>
            <GlassButton href="/account" label={c.nav.profile}>
              <AccountIcon width={19} height={19} />
            </GlassButton>
          </div>
        </header>

        <div className="relative z-10 mt-3 text-center">
          <h1 className="relative inline-block font-display text-[34px] font-black tracking-tight text-white" dir="ltr">
            {t.hub.title}
            <SparkleIcon width={16} height={16} className="absolute -top-1.5 -right-5 text-[#ffd2f0]" aria-hidden="true" />
          </h1>
          <p className="mt-0.5 text-[14px] text-white/80">{t.hub.subtitle}</p>
        </div>

        <HubBot
          labels={t.bot}
          layout="top"
          say={cue ? t.bot.modes[cue.key as keyof typeof t.bot.modes] : null}
          reaction={cue ? { move: MODE_MOVES[cue.key], id: cue.id } : null}
          className="relative mx-auto h-[clamp(300px,42dvh,390px)] w-full max-w-[440px]"
        />
      </section>

      <div className="relative z-10 -mt-4 space-y-3 px-4">
        <Link
          href="/ai-hub/chat"
          onPointerEnter={() => point("chat")}
          onFocus={() => point("chat")}
          className={`relative flex h-[100px] items-center gap-3 overflow-hidden rounded-card px-4 shadow-soft transition active:scale-[.98] ${THEME.chat.bg}`}
        >
          <span className={`grid size-[72px] shrink-0 place-items-center rounded-[20px] ${THEME.chat.tile}`}>
            <ChatArt className="h-[58px] w-[66px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className={`text-[18px] font-extrabold ${THEME.chat.title}`}>{c.chat[0]}</p>
            <p className="mt-1 text-[13px] text-ink-soft">{c.chat[1]}</p>
          </div>
          <Arrow en={en} className={`size-10 ${THEME.chat.btn}`} />
        </Link>

        <div className="grid grid-cols-2 gap-3">
          {(["grammar", "shadow", "speak", "listen"] as const).map((key) => {
            const th = THEME[key];
            return (
              <Link
                key={key}
                href={`/ai-hub/${key}`}
                onPointerEnter={() => point(key)}
                onFocus={() => point(key)}
                className={`relative flex h-[184px] flex-col overflow-hidden rounded-card p-3.5 shadow-soft transition active:scale-[.97] ${th.bg}`}
              >
                <span className={`grid h-[76px] place-items-center rounded-[18px] ${th.tile}`}>
                  <ModeArt mode={key} className="h-[62px] w-[92px]" />
                </span>
                <p className={`mt-2 text-[16px] font-extrabold ${th.title}`}>{c[key][0]}</p>
                <p className="mt-0.5 text-[11.5px] leading-5 text-ink-soft">{c[key][1]}</p>
                <Arrow en={en} className={`relative z-10 mt-auto size-8 ${th.btn}`} />
                <Wave color={th.wave} />
              </Link>
            );
          })}
        </div>
      </div>

      <HubNav labels={c.nav} />
    </div>
  );
}

function GlassButton({ href, label, children }: { href: "/account/help/guide" | "/notifications" | "/account"; label: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="relative grid size-10 place-items-center rounded-[13px] border border-white/12 bg-[linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.04))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.15)] backdrop-blur-md transition hover:bg-white/15"
    >
      {children}
    </Link>
  );
}

/** Round glass button with a chevron pointing the reading direction's "forward". */
function Arrow({ en, className = "" }: { en: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full text-white shadow-[0_4px_10px_rgb(30_35_64/0.18)] ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={en ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} />
      </svg>
    </span>
  );
}

function Wave({ color }: { color: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 40" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full">
      <path d="M0 26 C 40 10, 80 38, 120 22 S 180 12, 200 20 L200 40 L0 40Z" fill={color} opacity=".12" />
      <path d="M0 32 C 50 18, 90 42, 140 28 S 190 24, 200 28" fill="none" stroke={color} strokeOpacity=".35" strokeWidth="1.2" />
    </svg>
  );
}

/** Two glossy speech bubbles, the front one with typing dots. */
function ChatArt({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 100" className={className}>
      <defs>
        <linearGradient id="cb1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd6f2" />
          <stop offset="1" stopColor="#ff6fc4" />
        </linearGradient>
        <linearGradient id="cb2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9c4ff" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <path d="M58 14h44a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12h-6l2 12-14-12H58a12 12 0 0 1-12-12V26a12 12 0 0 1 12-12z" fill="url(#cb2)" opacity=".9" />
      <path d="M18 34h48a13 13 0 0 1 13 13v22a13 13 0 0 1-13 13H34l-16 12 3-12h-3A13 13 0 0 1 5 69V47a13 13 0 0 1 13-13z" fill="url(#cb1)" />
      <path d="M14 40c6-3 20-3 34-2" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="28" cy="58" r="4.5" fill="#fff" />
      <circle cx="42" cy="58" r="4.5" fill="#fff" />
      <circle cx="56" cy="58" r="4.5" fill="#fff" />
    </svg>
  );
}

/** Each mode's glossy object: book with 가, headphones, microphone, play button — each with a small waveform. */
function ModeArt({ mode, className = "" }: { mode: Exclude<ModeKey, "chat">; className?: string }) {
  const id = `ma-${mode}`;
  const [a, b] = {
    grammar: ["#b9c8ff", "#4f6dff"],
    shadow: ["#a8fff1", "#18b7a6"],
    speak: ["#e2ccff", "#8f55ff"],
    listen: ["#ffd8b0", "#ff8a3d"],
  }[mode];
  const wave = (x: number) => (
    <g stroke={b} strokeWidth="2.4" strokeLinecap="round" opacity=".95">
      {[6, 12, 18, 10, 14, 6].map((h, i) => (
        <line key={i} x1={x + i * 5} x2={x + i * 5} y1={40 - h / 2} y2={40 + h / 2} />
      ))}
    </g>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 120 80" className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="74" rx="34" ry="4" fill={b} opacity=".35" />
      {mode === "grammar" && (
        <>
          <path d="M22 18c12-4 24-3 37 4v48c-13-7-25-8-37-4z" fill={`url(#${id})`} />
          <path d="M98 18c-12-4-24-3-37 4v48c13-7 25-8 37-4z" fill={`url(#${id})`} opacity=".85" />
          <path d="M59 22v48" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
          <text x="40" y="52" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">가</text>
          <path d="M70 34h18M70 42h18M70 50h12" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {mode === "shadow" && (
        <>
          <path d="M26 48v-6a24 24 0 0 1 48 0v6" fill="none" stroke={`url(#${id})`} strokeWidth="7" strokeLinecap="round" />
          <rect x="18" y="44" width="16" height="24" rx="7" fill={`url(#${id})`} />
          <rect x="66" y="44" width="16" height="24" rx="7" fill={`url(#${id})`} />
          {wave(88)}
        </>
      )}
      {mode === "speak" && (
        <>
          <rect x="37" y="8" width="26" height="42" rx="13" fill={`url(#${id})`} />
          <path d="M43 18h14M43 26h14M43 34h14" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
          <path d="M30 40a20 20 0 0 0 40 0M50 60v10M40 70h20" fill="none" stroke={b} strokeWidth="4" strokeLinecap="round" />
          {wave(80)}
        </>
      )}
      {mode === "listen" && (
        <>
          <circle cx="44" cy="40" r="26" fill={`url(#${id})`} />
          <path d="M38 28v24l20-12z" fill="#fff" />
          <path d="M28 22a24 24 0 0 1 20-6" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" fill="none" />
          {wave(78)}
        </>
      )}
    </svg>
  );
}

/** This page's own tab bar (the app's bar is hidden in the AI section), in the app's style, with AI Hub raised in the middle. */
function HubNav({ labels }: { labels: { home: string; courses: string; library: string; me: string } }) {
  const item = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-ink-faint transition hover:text-ink";
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-app px-3 pb-3">
      <div className="relative flex h-[68px] items-end rounded-hero border border-line/60 bg-surface/95 px-2 pb-1 shadow-lift backdrop-blur-xl">
        <Link href="/home" className={item}>
          <HomeIcon width={22} height={22} />
          {labels.home}
        </Link>
        <Link href="/courses" className={item}>
          <VideoIcon width={22} height={22} />
          {labels.courses}
        </Link>
        <span className="flex flex-1 flex-col items-center">
          <span
            aria-current="page"
            className="-mt-8 grid size-[58px] place-items-center rounded-full border-4 border-cream bg-[radial-gradient(circle_at_35%_30%,#c9a8ff,#8f63d8_55%,#5a3aa8)] text-white shadow-[0_8px_18px_rgba(117,80,170,.45)]"
          >
            <SparkleIcon width={24} height={24} />
          </span>
          <span className="mt-1 pb-1 text-[11px] font-bold text-indigo-deep" dir="ltr">
            AI Hub
          </span>
        </span>
        <Link href="/library" className={item}>
          <LibraryIcon width={22} height={22} />
          {labels.library}
        </Link>
        <Link href="/account" className={item}>
          <AccountIcon width={22} height={22} />
          {labels.me}
        </Link>
      </div>
    </nav>
  );
}
