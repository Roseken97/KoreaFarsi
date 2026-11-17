"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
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

/** Glass tint per card: background gradient, border glow, the round arrow button and the wave at the bottom. */
const TINT: Record<Exclude<ModeKey, "chat">, { bg: string; ring: string; btn: string; wave: string }> = {
  grammar: {
    bg: "bg-[linear-gradient(160deg,rgba(76,110,245,.38),rgba(35,52,140,.30)_55%,rgba(18,26,74,.55))]",
    ring: "border-[#7d9bff]/35 shadow-[0_10px_30px_-10px_rgba(80,120,255,.55),inset_0_1px_0_rgba(255,255,255,.18)]",
    btn: "bg-[#5b7cff]/30 border-[#9fb4ff]/50",
    wave: "#6f8cff",
  },
  shadow: {
    bg: "bg-[linear-gradient(160deg,rgba(32,190,175,.36),rgba(16,110,118,.30)_55%,rgba(10,46,66,.55))]",
    ring: "border-[#5fe0cf]/35 shadow-[0_10px_30px_-10px_rgba(40,210,190,.5),inset_0_1px_0_rgba(255,255,255,.18)]",
    btn: "bg-[#2cc7b5]/30 border-[#7ff0e1]/50",
    wave: "#3fd8c4",
  },
  speak: {
    bg: "bg-[linear-gradient(160deg,rgba(150,90,245,.38),rgba(88,48,170,.30)_55%,rgba(36,20,84,.55))]",
    ring: "border-[#bb94ff]/35 shadow-[0_10px_30px_-10px_rgba(150,95,255,.55),inset_0_1px_0_rgba(255,255,255,.18)]",
    btn: "bg-[#9a63ff]/30 border-[#caa8ff]/50",
    wave: "#a67bff",
  },
  listen: {
    bg: "bg-[linear-gradient(160deg,rgba(250,150,70,.38),rgba(170,80,40,.30)_55%,rgba(70,30,30,.55))]",
    ring: "border-[#ffb27a]/35 shadow-[0_10px_30px_-10px_rgba(255,140,60,.5),inset_0_1px_0_rgba(255,255,255,.18)]",
    btn: "bg-[#ff9a4d]/30 border-[#ffc59a]/50",
    wave: "#ff9d55",
  },
};

// Soft edges so the cut-out pieces of the scene melt into the page's sky.
const fade = (mask: string): CSSProperties => ({
  maskImage: mask,
  WebkitMaskImage: mask,
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
});

/**
 * AI Hub, per the night-Seoul design: brand header with square glass buttons, title, the robot on its glowing stage
 * between the tower and the palace, a wide "smart chat" card, the four practice modes as tinted glass tiles (2×2),
 * and a dark tab bar of its own with AI Hub raised in the middle. Each mode's page lives under /ai-hub/<key>.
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
      {/* Scene pieces in physical positions, as in the design: tower left, palace right, over the water. */}
      <Image
        src="/ai-hub/city.webp"
        width={196}
        height={360}
        unoptimized
        loading="eager"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-[190px] left-0 w-[26%] max-w-[160px] opacity-90 select-none"
        style={fade("linear-gradient(to right, #000 55%, transparent), linear-gradient(to bottom, transparent, #000 20%, #000 72%, transparent)")}
      />
      <Image
        src="/ai-hub/palace.webp"
        width={209}
        height={300}
        unoptimized
        loading="eager"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-[250px] right-0 w-[28%] max-w-[170px] opacity-90 select-none"
        style={fade("linear-gradient(to left, #000 55%, transparent), linear-gradient(to bottom, transparent, #000 20%, #000 72%, transparent)")}
      />
      {/* Stars */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(1px_1px_at_12%_18%,#fff9,transparent),radial-gradient(1px_1px_at_28%_34%,#fff7,transparent),radial-gradient(1.5px_1.5px_at_66%_14%,#fffa,transparent),radial-gradient(1px_1px_at_82%_30%,#fff8,transparent),radial-gradient(1px_1px_at_48%_8%,#fff6,transparent),radial-gradient(1px_1px_at_90%_10%,#fff7,transparent)]" />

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
        <p className="mt-0.5 text-[14px] text-white/75">{t.hub.subtitle}</p>
      </div>

      {/* The stage: a glowing halo behind the robot; HubBot draws the floor rings and the speech bubble. */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[80px] left-1/2 aspect-square w-[min(66%,280px)] -translate-x-1/2 rounded-full border border-[#9fb6ff]/40 bg-[radial-gradient(circle,rgba(110,140,255,.22)_0%,rgba(80,90,200,.10)_55%,transparent_72%)] shadow-[0_0_40px_rgba(140,160,255,.35),inset_0_0_40px_rgba(140,160,255,.2)]"
        />
        <HubBot
          labels={t.bot}
          layout="top"
          say={cue ? t.bot.modes[cue.key as keyof typeof t.bot.modes] : null}
          reaction={cue ? { move: MODE_MOVES[cue.key], id: cue.id } : null}
          className="relative mx-auto h-[clamp(300px,42dvh,390px)] w-full max-w-[440px]"
        />
      </div>

      <div className="relative z-10 space-y-3 px-4">
        {/* Wide card: smart chat */}
        <Link
          href="/ai-hub/chat"
          onPointerEnter={() => point("chat")}
          onFocus={() => point("chat")}
          className="relative flex h-[104px] items-center gap-3 overflow-hidden rounded-[22px] border border-[#ff8ad8]/40 bg-[linear-gradient(110deg,rgba(236,72,153,.42),rgba(168,50,170,.34)_50%,rgba(70,30,110,.55))] px-4 shadow-[0_12px_34px_-10px_rgba(236,72,153,.6),inset_0_1px_0_rgba(255,255,255,.22)] backdrop-blur-md transition active:scale-[.98]"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[19px] font-extrabold text-white">{c.chat[0]}</p>
            <p className="mt-1 text-[13px] text-white/80">{c.chat[1]}</p>
          </div>
          <ChatArt className="h-[86px] w-[104px] shrink-0" />
          <span aria-hidden="true" className="h-14 w-px shrink-0 bg-white/25" />
          <Arrow en={en} className="size-10 border-[#ffb3e6]/60 bg-[#ff5fb8]/30" />
        </Link>

        {/* 2×2 practice modes */}
        <div className="grid grid-cols-2 gap-3">
          {(["grammar", "shadow", "speak", "listen"] as const).map((key) => {
            const tint = TINT[key];
            return (
              <Link
                key={key}
                href={`/ai-hub/${key}`}
                onPointerEnter={() => point(key)}
                onFocus={() => point(key)}
                className={`relative flex h-[178px] flex-col overflow-hidden rounded-[22px] border p-3.5 backdrop-blur-md transition active:scale-[.97] ${tint.bg} ${tint.ring}`}
              >
                <ModeArt mode={key} className="mx-auto h-[66px] w-[96px]" />
                <p className="mt-1.5 text-[16px] font-extrabold text-white">{c[key][0]}</p>
                <p className="mt-0.5 text-[11.5px] leading-5 text-white/75">{c[key][1]}</p>
                <Arrow en={en} className={`relative z-10 mt-auto size-8 ${tint.btn}`} />
                <Wave color={tint.wave} />
              </Link>
            );
          })}
        </div>

        <div className="flex justify-center gap-1.5 pt-1" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-white/30" />
          <span className="h-1.5 w-4 rounded-full bg-[#ff5fb8] shadow-[0_0_6px_#ff5fb8]" />
          <span className="size-1.5 rounded-full bg-white/30" />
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
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full border text-white backdrop-blur ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={en ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} />
      </svg>
    </span>
  );
}

function Wave({ color }: { color: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 40" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full">
      <path d="M0 26 C 40 10, 80 38, 120 22 S 180 12, 200 20 L200 40 L0 40Z" fill={color} opacity=".22" />
      <path d="M0 32 C 50 18, 90 42, 140 28 S 190 24, 200 28" fill="none" stroke={color} strokeOpacity=".6" strokeWidth="1.2" />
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
          <path d="M59 22v48" stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" />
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
          <path d="M28 22a24 24 0 0 1 20-6" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" fill="none" />
          {wave(78)}
        </>
      )}
    </svg>
  );
}

/** This page's own tab bar (the app's bar is hidden in the AI section), with AI Hub raised and lit in the middle. */
function HubNav({ labels }: { labels: { home: string; courses: string; library: string; me: string } }) {
  const item = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] text-white/65 transition hover:text-white";
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl px-3 pb-[max(10px,env(safe-area-inset-bottom))]">
      <div className="relative flex h-[66px] items-end rounded-[24px] border border-white/10 bg-[#0b1029]/90 px-2 pb-1 shadow-[0_-8px_30px_rgba(0,0,0,.45)] backdrop-blur-xl">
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
            className="-mt-7 grid size-[58px] place-items-center rounded-full border-2 border-[#ffb3e6]/70 bg-[radial-gradient(circle_at_35%_30%,#ff8fd2,#d946a8_55%,#7c2fb8)] text-white shadow-[0_0_24px_rgba(255,95,184,.75)]"
          >
            <SparkleIcon width={24} height={24} />
          </span>
          <span className="mt-1 pb-1 text-[11px] font-bold text-[#ff8fd2]" dir="ltr">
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
