"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { HubBot } from "@/components/ai-hub/bot/HubBot";
import type { BotReaction } from "@/components/ai-hub/bot/engine";
import { LogoMark } from "@/components/brand/Logo";
import { AccountIcon, BellIcon, GuideIcon, SparkleIcon } from "@/components/icons";
import { useI18n } from "@/lib/i18n/client";

type ToolKey = "chat" | "grammar" | "translator";

// A tool without a route is unpublished: don't render a disabled card or a broken link.
const HUB_TOOLS: ReadonlyArray<{ key: ToolKey; href: string | null }> = [
  { key: "chat", href: "/ai-hub/chat" },
  { key: "grammar", href: "/ai-hub/grammar" },
  { key: "translator", href: null },
];

const MODE_MOVES: Record<ToolKey, BotReaction> = {
  chat: "hop",
  grammar: "wink",
  translator: "nod",
};

const COPY = {
  fa: {
    chat: ["چت عمومی", "پرسش‌های عمومی دربارهٔ زبان و زندگی در کره"],
    grammar: ["راهنمای گرامر", "قواعد کره‌ای، همراه با مثال"],
    translator: ["مترجم کره‌ای", "ترجمهٔ فارسی و کره‌ای"],
    nav: { profile: "حساب من" },
  },
  en: {
    chat: ["General chat", "General questions about Korean and life in Korea"],
    grammar: ["Grammar guide", "Korean grammar with examples"],
    translator: ["Korean translator", "Persian and Korean translation"],
    nav: { profile: "My account" },
  },
} as const;

const THEME = {
  chat: "border-[#ff8ad8]/45 bg-[linear-gradient(100deg,rgba(236,72,153,.45),rgba(150,45,140,.38)_55%,rgba(60,24,90,.6))] shadow-[0_0_24px_-6px_rgba(236,72,153,.55),inset_0_1px_0_rgba(255,255,255,.18)]",
  grammar: "border-[#6f9bff]/45 bg-[linear-gradient(160deg,rgba(60,110,240,.5),rgba(30,60,160,.4)_55%,rgba(14,26,80,.65))] shadow-[0_0_22px_-8px_rgba(80,130,255,.6),inset_0_1px_0_rgba(255,255,255,.16)]",
  translator: "border-[#b48cff]/45 bg-[linear-gradient(160deg,rgba(140,80,230,.5),rgba(84,44,160,.42)_55%,rgba(34,18,80,.65))]",
} as const;

/** AI Hub: keep the night-Seoul stage and display only the published tools. */
export function AiPracticeView({ unread = false }: { unread?: boolean }) {
  const { m, locale } = useI18n();
  const en = locale === "en";
  const c = en ? COPY.en : COPY.fa;
  const t = m.aiPractice;
  const [cue, setCue] = useState<{ key: ToolKey; id: number } | null>(null);
  const point = (key: ToolKey) => setCue((prev) => (prev?.key === key ? prev : { key, id: (prev?.id ?? 0) + 1 }));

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
            <GlassButton href="/account" label={c.nav.profile}>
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
          <h1 className="relative inline-block font-display text-[34px] font-black tracking-tight text-white" dir="ltr">
            {t.hub.title}
            <SparkleIcon width={16} height={16} className="absolute -top-1.5 -right-5 text-[#ffd2f0]" aria-hidden="true" />
          </h1>
          <p className="mt-0.5 text-[14px] text-white/80">{t.hub.subtitle}</p>
        </div>

        <HubBot
          labels={t.bot}
          layout="top"
          say={cue && cue.key !== "translator" ? t.bot.modes[cue.key] : null}
          reaction={cue ? { move: MODE_MOVES[cue.key], id: cue.id } : null}
          className="relative mx-auto h-[clamp(300px,42dvh,390px)] w-full max-w-[440px]"
        />
      </section>

      <div className="relative z-10 -mt-4 space-y-3 px-4">
        {HUB_TOOLS.map(({ key, href }) => {
          if (!href) return null;
          return (
            <Link
              key={key}
              href={href}
              onPointerEnter={() => point(key)}
              onFocus={() => point(key)}
              className={`relative flex min-h-[108px] items-center gap-3 overflow-hidden rounded-[26px] border px-4 py-2 backdrop-blur-md transition active:scale-[.98] ${THEME[key]}`}
            >
              <Arrow className="size-11" />
              <div className="min-w-0 flex-1">
                <p className="text-[20px] font-extrabold text-white">{c[key][0]}</p>
                <p className="mt-1 text-[13px] text-white/80">{c[key][1]}</p>
              </div>
              <span aria-hidden="true" className="h-14 w-px shrink-0 bg-white/25" />
              {key === "grammar" ? <GrammarArt className="h-[84px] w-[104px] shrink-0" /> : <ChatArt className="h-[84px] w-[104px] shrink-0" />}
            </Link>
          );
        })}
      </div>

    </div>
  );
}

function GlassButton({ href, label, children }: { href: "/account/help/guide" | "/notifications" | "/account" | "/home"; label: string; children: ReactNode }) {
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

/** The grammar card keeps its original blue Hangul book. */
function GrammarArt({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 90" className={className} style={glow("#3f5ee8")}>
      <defs>
        <linearGradient id="grammar-book" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fb0ff" />
          <stop offset="1" stopColor="#3f5ee8" />
        </linearGradient>
      </defs>
      <g transform="rotate(-14 60 45)">
        <rect x="26" y="26" width="72" height="50" rx="8" fill="#dfe6ff" />
        <path d="M30 70h64" stroke="#aab8e8" strokeWidth="2" />
        <path d="M30 65h64" stroke="#aab8e8" strokeWidth="1.5" />
        <rect x="20" y="14" width="74" height="52" rx="9" fill="url(#grammar-book)" />
        <rect x="20" y="14" width="10" height="52" rx="5" fill="#2c44c0" opacity=".55" />
        <path d="M34 20h50" stroke="#fff" strokeOpacity=".4" strokeWidth="2.5" strokeLinecap="round" />
        <text x="62" y="50" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff">가</text>
      </g>
    </svg>
  );
}
