"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { ArcCarousel, type ArcCard } from "@/components/ai-hub/ArcCarousel";
import { MODE_ILLUSTRATIONS } from "@/components/ai-hub/ModeIllustrations";
import { HubBot } from "@/components/ai-hub/bot/HubBot";
import type { BotReaction } from "@/components/ai-hub/bot/engine";
import { LogoMark } from "@/components/brand/Logo";
import {
  BellIcon,
  GuideIcon,
  ChatBubbleIcon,
  DictionaryIcon,
  HeadphonesIcon,
  MicIcon,
  SparkleIcon,
} from "@/components/icons";
import { useI18n } from "@/lib/i18n/client";

const SECTION_STYLE: Record<
  string,
  Pick<ArcCard, "Icon" | "bg" | "text" | "korean" | "live" | "Illustration">
> = {
  chat: {
    Icon: ChatBubbleIcon,
    bg: "bg-gradient-to-br from-[#a07ccc] to-[#6a479e]",
    text: "text-white",
    korean: "채팅",
    live: true,
    Illustration: MODE_ILLUSTRATIONS.chat,
  },
  speak: {
    Icon: MicIcon,
    bg: "bg-gradient-to-br from-[#7690ea] to-[#3a4a93]",
    text: "text-white",
    korean: "말하기",
    live: true,
    Illustration: MODE_ILLUSTRATIONS.speak,
  },
  listen: {
    Icon: HeadphonesIcon,
    bg: "bg-gradient-to-br from-[#e98a8f] to-[#a2434d]",
    text: "text-white",
    korean: "듣기",
    live: true,
    Illustration: MODE_ILLUSTRATIONS.listen,
  },
  shadow: {
    Icon: MicIcon,
    bg: "bg-gradient-to-br from-[#4fb89b] to-[#1f6e5c]",
    text: "text-white",
    korean: "섀도잉",
    live: true,
    Illustration: MODE_ILLUSTRATIONS.shadow,
  },
  grammar: {
    Icon: DictionaryIcon,
    bg: "bg-gradient-to-br from-[#d99a4f] to-[#8a5612]",
    text: "text-white",
    korean: "문법",
    live: true,
    Illustration: MODE_ILLUSTRATIONS.grammar,
  },
};

/** The robot's move when the learner swipes to each mode. */
const MODE_MOVES: Record<string, BotReaction> = {
  chat: "hop",
  speak: "nod",
  listen: "look",
  shadow: "wave",
  grammar: "wink",
};

/** Falling petals: horizontal start, delay and size, so they never move in step. */
const PETALS = [
  [12, 0, 14],
  [30, 4.5, 10],
  [55, 2, 12],
  [72, 7, 9],
  [88, 3, 13],
  [44, 9, 8],
] as const;

// Soft edges so the cut-out pieces of the reference scene melt into the page's sky.
const fade = (mask: string): CSSProperties => ({
  maskImage: mask,
  WebkitMaskImage: mask,
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
});

/**
 * AI Hub: brand header and title, then the robot on its night-Seoul stage (blossoms, Namsan tower, a palace,
 * a glowing halo and drifting petals), then the practice modes as wide floating cards. Each card's page lives under /ai-hub/<key>.
 */
export function AiPracticeView({ unread = false }: { unread?: boolean }) {
  const { m, locale } = useI18n();
  const nf = new Intl.NumberFormat(locale);
  const t = m.aiPractice;
  const [cue, setCue] = useState<{ key: string; id: number } | null>(null);

  const cards: ArcCard[] = (
    ["chat", "speak", "listen", "shadow", "grammar"] as const
  ).map((key) => ({
    key,
    label: t.sections[key],
    href: `/ai-hub/${key}`,
    ...SECTION_STYLE[key],
  }));

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      {/* Scene pieces, in physical positions like the reference: blossoms top-left, tower left, palace right. */}
      <Image
        src="/ai-hub/blossom.webp"
        width={430}
        height={260}
        unoptimized
        loading="eager"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-[74px] left-0 w-[40%] max-w-[230px] select-none"
        style={fade(
          "linear-gradient(to bottom, transparent, #000 30%), radial-gradient(ellipse 100% 70% at 0% 50%, #000 45%, transparent 100%)",
        )}
      />
      <Image
        src="/ai-hub/city.webp"
        width={196}
        height={360}
        unoptimized
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-[260px] left-0 w-[24%] max-w-[150px] select-none"
        style={fade(
          "linear-gradient(to right, #000 55%, transparent), linear-gradient(to bottom, transparent, #000 25%, #000 75%, transparent)",
        )}
      />
      <Image
        src="/ai-hub/palace.webp"
        width={209}
        height={300}
        unoptimized
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-[290px] right-0 w-[26%] max-w-[160px] select-none"
        style={fade(
          "linear-gradient(to left, #000 55%, transparent), linear-gradient(to bottom, transparent, #000 25%, #000 75%, transparent)",
        )}
      />
      {PETALS.map(([left, delay, size], i) => (
        <span
          key={i}
          aria-hidden="true"
          className="animate-petal pointer-events-none absolute top-24 rounded-[60%_0_60%_0] bg-gradient-to-br from-[#ffc1e3] to-[#f472b6] opacity-0 shadow-[0_0_8px_rgba(244,114,182,.6)]"
          style={{
            left: `${left}%`,
            width: size,
            height: size * 0.75,
            animationDelay: `${delay}s`,
          }}
        />
      ))}

      <header
        className="relative z-10 flex items-center justify-between px-4 pt-5"
        dir="ltr"
      >
        <span className="flex items-center gap-2">
          <LogoMark size={36} />
          <span className="flex flex-col leading-tight text-white">
            <span className="text-[15px] font-bold">
              KoreaFarsi<sup className="text-[8px]">®</sup>
            </span>
            <span className="text-[11px] text-white/75">{t.hub.brand}</span>
          </span>
        </span>
        <div className="flex items-center gap-2">
          <Link
            href="/account/help/guide"
            aria-label={m.guide.helpRow.title}
            className="grid size-11 place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <GuideIcon width={20} height={20} />
          </Link>
          <Link
            href="/notifications"
            aria-label={t.hub.notifications}
            className="relative grid size-11 place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <BellIcon width={20} height={20} />
            {unread && (
              <span className="absolute top-2.5 end-2.5 size-2 rounded-full bg-[#ff6fdb] ring-2 ring-[#3a1a86]" />
            )}
          </Link>
          {/* No tab bar in the AI section: this is the way back to the app's home. */}
          <Link
            href="/home"
            aria-label={locale === "en" ? "Back" : "بازگشت"}
            className="grid size-11 place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={locale === "en" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
            </svg>
          </Link>
        </div>
      </header>

      <div className="relative z-10 mt-2 text-center">
        <h1
          className="relative inline-block bg-gradient-to-b from-white to-[#d8c4ff] bg-clip-text font-display text-4xl font-black tracking-tight text-transparent"
          dir="ltr"
        >
          {t.hub.title}
          <SparkleIcon
            width={18}
            height={18}
            className="absolute -top-2 -right-5 text-[#e9d5ff]"
            aria-hidden="true"
          />
        </h1>
        <p className="mt-1 text-[15px] text-white/85">{t.hub.subtitle}</p>
      </div>

      {/* The stage: a glowing halo behind the robot; HubBot draws the floor rings and the speech bubble. */}
      <div className="relative mt-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[92px] left-1/2 aspect-square w-[min(72%,300px)] -translate-x-1/2 rounded-full border border-[#d8b4fe]/50 bg-[radial-gradient(circle,rgba(168,85,247,.28)_0%,rgba(124,58,237,.12)_55%,transparent_72%)] shadow-[0_0_40px_rgba(192,132,252,.45),inset_0_0_40px_rgba(192,132,252,.25)]"
        />
        <HubBot
          labels={t.bot}
          layout="top"
          say={cue ? t.bot.modes[cue.key as keyof typeof t.bot.modes] : null}
          reaction={cue ? { move: MODE_MOVES[cue.key], id: cue.id } : null}
          className="relative mx-auto h-[clamp(330px,46dvh,420px)] w-full max-w-[460px]"
        />
      </div>

      <div className="relative z-10 mt-1 px-2">
        <ArcCarousel
          cards={cards}
          labels={t.card}
          formatNumber={(n) => nf.format(n)}
          shape="landscape"
          onChange={(key) =>
            setCue((prev) => ({ key, id: (prev?.id ?? 0) + 1 }))
          }
        />
      </div>
    </div>
  );
}
