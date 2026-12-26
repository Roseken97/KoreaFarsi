"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { HubBot } from "@/components/ai-hub/bot/HubBot";
import type { BotReaction } from "@/components/ai-hub/bot/engine";
import { BellIcon, GuideIcon, SparkleIcon } from "@/components/icons";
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
    bg: "bg-[linear-gradient(100deg,#fbe8f3,#f3e6f5)]",
    ring: "border-[#ead1e7] shadow-[0_10px_24px_#7550aa20]",
    wave: "#ff6fc4",
  },
  grammar: {
    bg: "bg-[linear-gradient(160deg,#e9eefe,#f3efff)]",
    ring: "border-[#dce4f7] shadow-[0_10px_24px_#6577c320]",
    wave: "#5b8cff",
  },
  shadow: {
    bg: "bg-[linear-gradient(160deg,rgba(30,170,150,.48),rgba(16,100,100,.4)_55%,rgba(8,44,60,.65))]",
    ring: "border-[#4fd8c2]/45 shadow-[0_0_22px_-8px_rgba(40,210,190,.55),inset_0_1px_0_rgba(255,255,255,.16)]",
    wave: "#3fd8c4",
  },
  speak: {
    bg: "bg-[linear-gradient(160deg,#f0e9fa,#e6eafb)]",
    ring: "border-[#e1d5f1] shadow-[0_10px_24px_#7550aa20]",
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
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_50%_30%,#e8e1fb,#f9f6ff_62%,#fff)] pb-3">
        <Image
          src="/ai-hub/seoul-night.webp"
          width={1400}
          height={700}
          unoptimized
          loading="eager"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-[150px] left-1/2 w-[160%] max-w-none -translate-x-1/2 opacity-25 select-none sm:top-[120px] sm:w-[120%]"
          style={{ maskImage: "linear-gradient(to bottom, transparent, #000 25%, #000 65%, transparent 98%)" }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-white" />

        <header className="relative z-10 flex items-center justify-between px-4 pt-5" dir="ltr">
          <div className="flex items-center gap-2">
            <GlassButton href="/account/help/guide" label={m.guide.helpRow.title}>
              <GuideIcon width={19} height={19} />
            </GlassButton>
            <GlassButton href="/notifications" label={t.hub.notifications}>
              <BellIcon width={19} height={19} />
              {unread && <span className="absolute top-2 right-2 size-2 rounded-full bg-[#ff5fb8] shadow-[0_0_6px_#ff5fb8]" />}
            </GlassButton>
            <GlassButton href="/ai-hub/profile" label={c.nav.profile}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="5"/><path d="M12 7V3m-2 0h4M2 12v4m20-4v4"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M9.5 16q2.5 2 5 0"/></svg>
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
          <h1 className="relative inline-block font-display text-[30px] font-bold tracking-tight text-ink" dir="auto">
            {en ? "Hello!" : "سلام!"}
            <SparkleIcon width={16} height={16} className="absolute -top-1.5 -end-5 text-violet" aria-hidden="true" />
          </h1>
          <p className="mt-0.5 text-[14px] text-ink-soft">{en ? "I’m KoreaFarsi’s personal assistant. How can I help?" : "من دستیار اختصاصی کوریافارسی‌ام. چه کمکی می‌تونم بهت بکنم؟"}</p>
        </div>

        <HubBot
          labels={t.bot}
          layout="top"
          say={cue ? t.bot.modes[cue.key as keyof typeof t.bot.modes] : null}
          reaction={cue ? { move: MODE_MOVES[cue.key], id: cue.id } : null}
          className="relative mx-auto h-[clamp(270px,36dvh,320px)] w-full max-w-[440px]"
        />
      </section>

      <div className="relative z-10 space-y-3 px-4">
        <h2 className="text-right text-lg font-bold text-ink">{en ? "Practice with your assistant" : "با دستیار تمرین کن"}</h2>
        <div className="grid grid-cols-2 gap-3">
        <Link
          href="/ai-hub/chat"
          onPointerEnter={() => point("chat")}
          onFocus={() => point("chat")}
          className={`relative flex h-[156px] flex-col justify-between overflow-hidden rounded-[24px] border p-3 backdrop-blur-md transition active:scale-[.98] ${THEME.chat.bg} ${THEME.chat.ring}`}
        >
          <Image src="/ui-refresh/chat.svg" alt="" width={64} height={64} className="absolute end-2 top-1 size-14" />
          <div className="min-w-0 flex-1">
            <p lang="ko" className="mt-11 text-[10px] text-ink-soft">채팅</p><p className="text-[15px] font-bold text-ink">{c.chat[0]}</p>
            <p className="mt-1 text-[11px] leading-4 text-ink-soft">{c.chat[1]}</p>
          </div>
          <Arrow className="size-6" />
        </Link>

        <Link
          href="/ai-hub/writing"
          className="relative flex h-[156px] flex-col justify-between overflow-hidden rounded-[24px] border border-[#e8d2e8] bg-[linear-gradient(100deg,#fce7f1,#f3e8fb)] p-3 shadow-[0_10px_24px_#7550aa20] backdrop-blur-md transition active:scale-[.98]"
        >
          <span className="absolute start-3 top-3 rounded-full bg-[#fff4d9] px-2 py-1 text-[10px] font-bold text-gold-deep">✦ PRO</span>
          <Image src="/ui-refresh/writing.svg" alt="" width={64} height={64} className="absolute end-2 top-1 size-14" />
          <div className="min-w-0 flex-1">
            <p lang="ko" className="mt-11 text-[10px] text-ink-soft">쓰기</p><p className="text-[15px] font-bold text-ink">{c.writing[0]}</p>
            <p className="mt-1 text-[11px] leading-4 text-ink-soft">{c.writing[1]}</p>
          </div>
          <Arrow className="size-6" />
        </Link>

          {(["grammar", "speak"] as const).map((key) => {
            const th = THEME[key];
            return (
              <Link
                key={key}
                href={`/ai-hub/${key}`}
                onPointerEnter={() => point(key)}
                onFocus={() => point(key)}
                className={`relative flex h-[156px] flex-col overflow-hidden rounded-[24px] border p-3 backdrop-blur-md transition active:scale-[.97] ${th.bg} ${th.ring}`}
              >
                <span className="absolute start-3 top-3 rounded-full bg-[#fff4d9] px-2 py-1 text-[10px] font-bold text-gold-deep">✦ PRO</span>
                <Image src={`/ui-refresh/${key}.svg`} alt="" width={64} height={64} className="absolute end-2 top-1 size-14" />
                <p lang="ko" className="mt-11 text-[10px] text-ink-soft">{key === "grammar" ? "문법" : "대화"}</p><p className="text-[15px] font-bold text-ink">{c[key][0]}</p>
                <p dir="auto" className="mt-1 text-[11px] leading-4 text-ink-soft">{c[key][1]}</p>
                <Arrow className="mt-auto size-6" />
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
      className="relative grid size-10 place-items-center rounded-[13px] border border-line bg-white text-ink shadow-soft backdrop-blur-md transition hover:bg-violet-soft"
    >
      {children}
    </Link>
  );
}

/** Round frosted button with a ">" chevron, as in the design. */
function Arrow({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full border border-line bg-white text-ink shadow-soft ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 5 7 7-7 7" />
      </svg>
    </span>
  );
}
