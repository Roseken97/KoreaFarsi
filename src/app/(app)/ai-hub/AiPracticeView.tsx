"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { HubBot } from "@/components/ai-hub/bot/HubBot";
import type { BotReaction } from "@/components/ai-hub/bot/engine";
import { LogoMark } from "@/components/brand/Logo";
import { AccountIcon, BellIcon, GuideIcon, SparkleIcon } from "@/components/icons";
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
    chat: ["چت عمومی", "سؤال‌هات رو از دستیار بپرس"],
    grammar: ["گرامر", "آموزش، توضیح و تمرین قواعد"],
    shadow: ["شدوینگ", "تکرار و تقلید از گفتار طبیعی"],
    speak: ["مکالمه", "تمرین مکالمه در موقعیت‌های واقعی"],
    listen: ["شنیداری", "تقویت مهارت شنیداری"],
    writing: ["اصلاح رایتینگ", "متنت رو بفرست و نمره و پیشنهاد اصلاح بگیر"],
    nav: { profile: "پروفایل دستیار" },
  },
  en: {
    chat: ["General chat", "Ask the assistant a question"],
    grammar: ["Grammar", "Lessons, explanations and practice"],
    shadow: ["Shadowing", "Repeat and mimic natural speech"],
    speak: ["Conversation", "Practise real-life conversations"],
    listen: ["Listening", "Build your listening skills"],
    writing: ["Writing feedback", "Submit a text for a score and corrections"],
    nav: { profile: "Assistant profile" },
  },
} as const;

/** Each card's tint for the dark glass look: gradient fill, border + glow, and the wave/illustration colour. */
const THEME: Record<ModeKey, { bg: string; ring: string; wave: string }> = {
  chat: {
    bg: "bg-[linear-gradient(100deg,rgba(236,72,153,.45),rgba(150,45,140,.38)_55%,rgba(60,24,90,.6))]",
    ring: "border-[#ff8ad8]/45 shadow-[0_0_24px_-6px_rgba(236,72,153,.55),inset_0_1px_0_rgba(255,255,255,.18)]",
    wave: "#ff6fc4",
  },
  grammar: {
    bg: "bg-[linear-gradient(160deg,rgba(60,110,240,.5),rgba(30,60,160,.4)_55%,rgba(14,26,80,.65))]",
    ring: "border-[#6f9bff]/45 shadow-[0_0_22px_-8px_rgba(80,130,255,.6),inset_0_1px_0_rgba(255,255,255,.16)]",
    wave: "#5b8cff",
  },
  shadow: {
    bg: "bg-[linear-gradient(160deg,rgba(30,170,150,.48),rgba(16,100,100,.4)_55%,rgba(8,44,60,.65))]",
    ring: "border-[#4fd8c2]/45 shadow-[0_0_22px_-8px_rgba(40,210,190,.55),inset_0_1px_0_rgba(255,255,255,.16)]",
    wave: "#3fd8c4",
  },
  speak: {
    bg: "bg-[linear-gradient(160deg,rgba(140,80,230,.5),rgba(84,44,160,.42)_55%,rgba(34,18,80,.65))]",
    ring: "border-[#b48cff]/45 shadow-[0_0_22px_-8px_rgba(150,95,255,.6),inset_0_1px_0_rgba(255,255,255,.16)]",
    wave: "#a67bff",
  },
  listen: {
    bg: "bg-[linear-gradient(160deg,rgba(225,120,55,.5),rgba(140,64,34,.42)_55%,rgba(56,26,30,.65))]",
    ring: "border-[#ffa66b]/45 shadow-[0_0_22px_-8px_rgba(255,140,60,.55),inset_0_1px_0_rgba(255,255,255,.16)]",
    wave: "#ff9d55",
  },
};

/**
 * AI Hub: the robot stands on the water of a night-Seoul scene (Namsan tower left, the palace right) under the brand
 * header and title. Below it, on the dark navy page, the practice modes as tinted dark-glass cards, each in its own
 * colour. The hub links to chat, writing feedback, grammar and conversation.
 */
export function AiPracticeView({ unread = false }: { unread?: boolean }) {
  const { m, locale } = useI18n();
  const en = locale === "en";
  const c = en ? COPY.en : COPY.fa;
  const t = m.aiPractice;
  const [cue, setCue] = useState<{ key: ModeKey; id: number } | null>(null);
  const point = (key: ModeKey) => setCue((prev) => (prev?.key === key ? prev : { key, id: (prev?.id ?? 0) + 1 }));

  return (
    <div className="relative mx-auto w-full max-w-2xl pb-10">
      {/* Night scene: the sky colour of the picture fills above it; the picture sits behind the robot's feet. */}
      <section className="relative overflow-hidden bg-[linear-gradient(to_bottom,#000731,#000638_45%,#060a2c)] pb-10">
        <Image
          src="/ai-hub/seoul-night.webp"
          width={1400}
          height={700}
          unoptimized
          loading="eager"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-[150px] left-1/2 w-[160%] max-w-none -translate-x-1/2 select-none sm:top-[120px] sm:w-[120%]"
          // Soft edges all round so the picture melts into the page instead of ending on a line.
          style={{
            maskImage: "linear-gradient(to bottom, transparent, #000 18%, #000 62%, transparent 96%), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 18%, #000 62%, transparent 96%), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)",
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#060a2c]" />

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
            <GlassButton href="/ai-hub/profile" label={c.nav.profile}>
              <AccountIcon width={19} height={19} />
            </GlassButton>
            {/* No tab bar in the AI section: this is the way back to the app's home. */}
            <GlassButton href="/home" label={en ? "Back" : "بازگشت"}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={en ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
              </svg>
            </GlassButton>
          </div>
        </header>

        <div className="relative z-10 mt-3 text-center">
          <h1 className="relative inline-block font-display text-[34px] font-black tracking-tight text-white" dir="auto">
            {t.hub.title}
            <SparkleIcon width={16} height={16} className="absolute -top-1.5 -end-5 text-[#ffd2f0]" aria-hidden="true" />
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
        <Link href="/ai-hub/plans" className="flex items-center justify-between rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/15">
          <span>{en ? "Mini Plus plans" : "پلن‌های مینی پلاس"}</span><span aria-hidden="true">←</span>
        </Link>
        <Link
          href="/ai-hub/chat"
          onPointerEnter={() => point("chat")}
          onFocus={() => point("chat")}
          className={`relative flex h-[108px] items-center gap-3 overflow-hidden rounded-[26px] border px-4 backdrop-blur-md transition active:scale-[.98] ${THEME.chat.bg} ${THEME.chat.ring}`}
        >
          <Arrow className="size-11" />
          <div className="min-w-0 flex-1">
            <p className="text-[20px] font-extrabold text-white">{c.chat[0]}</p>
            <p className="mt-1 text-[13px] text-white/80">{c.chat[1]}</p>
          </div>
          <span aria-hidden="true" className="h-14 w-px shrink-0 bg-white/25" />
          <ChatArt className="h-[84px] w-[104px] shrink-0" />
        </Link>

        <Link
          href="/ai-hub/writing"
          className="relative flex h-[84px] items-center gap-3 overflow-hidden rounded-[24px] border border-[#ffc0d9]/45 bg-[linear-gradient(100deg,rgba(239,120,170,.45),rgba(108,45,120,.5))] px-4 shadow-[0_0_22px_-8px_rgba(255,120,190,.5)] backdrop-blur-md transition active:scale-[.98]"
        >
          <Arrow className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="text-[19px] font-extrabold text-white">{c.writing[0]}</p>
            <p className="mt-1 text-[12px] text-white/80">{c.writing[1]}</p>
          </div>
          <span className="text-3xl text-white/80" aria-hidden="true">✍️</span>
        </Link>

        <div className="grid grid-cols-2 gap-3">
          {(["grammar", "speak"] as const).map((key) => {
            const th = THEME[key];
            return (
              <Link
                key={key}
                href={`/ai-hub/${key}`}
                onPointerEnter={() => point(key)}
                onFocus={() => point(key)}
                className={`relative flex h-[178px] flex-col overflow-hidden rounded-[24px] border p-3.5 backdrop-blur-md transition active:scale-[.97] ${th.bg} ${th.ring}`}
              >
                {/* Physical layout like the design: title on the left, the object on the right. */}
                <div dir="ltr" className="flex items-start justify-between gap-1">
                  <p className="pt-2 text-[18px] font-extrabold text-white">{c[key][0]}</p>
                  <ModeArt mode={key} className="-me-1 -mt-1 h-[64px] w-[84px] shrink-0" />
                </div>
                <p dir="auto" className="mt-1 text-left text-[12px] leading-5 text-white/80">{c[key][1]}</p>
                <div dir="ltr" className="relative z-10 mt-auto">
                  <Arrow className="size-9" />
                </div>
                <Wave color={th.wave} />
              </Link>
            );
          })}
        </div>
      </div>

    </div>
  );
}

function GlassButton({ href, label, children }: { href: "/account/help/guide" | "/notifications" | "/account" | "/ai-hub/profile" | "/home"; label: string; children: ReactNode }) {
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

/** Round frosted button with a ">" chevron, as in the design. */
function Arrow({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full border border-white/20 bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.2)] ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 5 7 7-7 7" />
      </svg>
    </span>
  );
}

/** Soft layered waves along the bottom of a tile. */
function Wave({ color }: { color: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 70" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-[70px] w-full">
      <path d="M0 50 C 50 30, 90 62, 140 38 S 190 20, 200 26 L200 70 L0 70Z" fill={color} opacity=".14" />
      <path d="M0 58 C 60 40, 110 70, 160 46 S 195 40, 200 42 L200 70 L0 70Z" fill={color} opacity=".12" />
      <path d="M0 44 C 50 26, 100 58, 150 32 S 192 18, 200 22" fill="none" stroke={color} strokeOpacity=".35" strokeWidth="1" />
      <path d="M0 52 C 55 36, 105 64, 155 40 S 194 30, 200 32" fill="none" stroke={color} strokeOpacity=".22" strokeWidth="1" />
    </svg>
  );
}

const glow = (c: string) => ({ filter: `drop-shadow(0 6px 10px ${c}66)` });

/** Two glossy pink speech bubbles with typing dots. */
function ChatArt({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 100" className={className} style={glow("#ff4fb0")}>
      <defs>
        <linearGradient id="cb1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb3e3" />
          <stop offset="1" stopColor="#e0479f" />
        </linearGradient>
        <linearGradient id="cb2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff9ad8" />
          <stop offset="1" stopColor="#c0358e" />
        </linearGradient>
      </defs>
      <path d="M54 8h46a13 13 0 0 1 13 13v22a13 13 0 0 1-13 13h-8l2 13-15-13H54a13 13 0 0 1-13-13V21A13 13 0 0 1 54 8z" fill="url(#cb2)" />
      <path d="M50 14c8-3 24-3 40-2" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="66" cy="32" r="4" fill="#fff" />
      <circle cx="78" cy="32" r="4" fill="#fff" />
      <circle cx="90" cy="32" r="4" fill="#fff" />
      <path d="M18 40h40a13 13 0 0 1 13 13v18a13 13 0 0 1-13 13H34l-14 12 2-12h-4A13 13 0 0 1 5 71V53a13 13 0 0 1 13-13z" fill="url(#cb1)" />
      <path d="M12 47c6-3 18-3 30-2" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="62" r="4" fill="#fff" />
      <circle cx="37" cy="62" r="4" fill="#fff" />
      <circle cx="50" cy="62" r="4" fill="#fff" />
    </svg>
  );
}

/** Each mode's glossy object, as in the design: a book with 가, headphones around a waveform, a microphone between waveforms, a play button over a waveform. */
function ModeArt({ mode, className = "" }: { mode: Exclude<ModeKey, "chat">; className?: string }) {
  const id = `ma-${mode}`;
  const [a, b] = {
    grammar: ["#8fb0ff", "#3f5ee8"],
    shadow: ["#b5f3e8", "#4aa89a"],
    speak: ["#e3cfff", "#9a66f0"],
    listen: ["#ffc08a", "#f0782e"],
  }[mode];
  const bars = (x: number, y: number, hs: number[], color: string, gap = 4.5) => (
    <g stroke={color} strokeWidth="2.4" strokeLinecap="round">
      {hs.map((h, i) => (
        <line key={i} x1={x + i * gap} x2={x + i * gap} y1={y - h / 2} y2={y + h / 2} />
      ))}
    </g>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 120 90" className={className} style={glow(b)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      {mode === "grammar" && (
        <g transform="rotate(-14 60 45)">
          <rect x="26" y="26" width="72" height="50" rx="8" fill="#dfe6ff" />
          <path d="M30 70h64" stroke="#aab8e8" strokeWidth="2" />
          <path d="M30 65h64" stroke="#aab8e8" strokeWidth="1.5" />
          <rect x="20" y="14" width="74" height="52" rx="9" fill={`url(#${id})`} />
          <rect x="20" y="14" width="10" height="52" rx="5" fill="#2c44c0" opacity=".55" />
          <path d="M34 20h50" stroke="#fff" strokeOpacity=".4" strokeWidth="2.5" strokeLinecap="round" />
          <text x="62" y="50" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff">가</text>
        </g>
      )}
      {mode === "shadow" && (
        <>
          <path d="M24 56v-10a36 36 0 0 1 72 0v10" fill="none" stroke={`url(#${id})`} strokeWidth="7" strokeLinecap="round" />
          <rect x="14" y="48" width="18" height="30" rx="8" fill={`url(#${id})`} />
          <rect x="88" y="48" width="18" height="30" rx="8" fill={`url(#${id})`} />
          {bars(40, 62, [8, 16, 26, 14, 30, 18, 24, 10, 6], "#5ff5dc")}
        </>
      )}
      {mode === "speak" && (
        <>
          <rect x="47" y="6" width="26" height="46" rx="13" fill={`url(#${id})`} />
          <path d="M51 14c4-2 10-2 14 0" stroke="#fff" strokeOpacity=".5" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M38 42a22 22 0 0 0 44 0M60 64v12M48 78h24" fill="none" stroke={b} strokeWidth="4" strokeLinecap="round" />
          {bars(8, 36, [6, 14, 22, 12, 18, 8], "#c39bff")}
          {bars(89, 36, [8, 18, 12, 22, 14, 6], "#c39bff")}
        </>
      )}
      {mode === "listen" && (
        <>
          <rect x="38" y="4" width="48" height="40" rx="11" fill={`url(#${id})`} />
          <path d="M42 10c6-3 24-3 38-1" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M55 15v18l15-9z" fill="#fff" />
          {bars(24, 68, [6, 12, 20, 10, 26, 16, 30, 12, 22, 8, 16, 6, 10, 18, 8], "#ff9a52", 5)}
        </>
      )}
    </svg>
  );
}
