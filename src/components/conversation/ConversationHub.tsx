import Link from "next/link";
import type { ReactNode } from "react";
import { TALK_TOPICS } from "@/components/chat/talk-topics";
import type { ConversationHub as Hub } from "@/lib/ai-modes/types";

const nfFor = (fa: boolean) => new Intl.NumberFormat(fa ? "fa-IR" : "en-US");
const SUGGESTED = TALK_TOPICS.slice(0, 6);

/**
 * AI Hub → Conversation, laid out like the reference: a Seoul-blossom banner with the waving robot and the tagline,
 * three ways to practise (free talk, situational role-play, the lessons' conversations), suggested real-life topics
 * and the learner's progress through the lesson conversations.
 */
export function ConversationHub({ hub, fa }: { hub: Hub; fa: boolean }) {
  const nf = nfFor(fa);
  const pct = hub.total ? Math.round((hub.completed / hub.total) * 100) : 0;

  return (
    <div className="-mx-4 -mt-6 -mb-32 min-h-dvh bg-[#f6f3fd] pb-10">
      {/* Banner */}
      <header className="relative h-[330px] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/vocab/seoul-blossom.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover object-[60%_40%]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(84,48,180,0.9)_0%,rgba(120,80,215,0.45)_45%,rgba(246,243,253,0)_80%,#f6f3fd_100%)]" />
        <div className="relative flex items-start gap-3 px-4 pt-5">
          <Link
            href="/ai-hub"
            aria-label={fa ? "بازگشت" : "Back"}
            className={GLASS}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={fa ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} />
            </svg>
          </Link>
          <div className="min-w-0 flex-1 text-center text-white">
            <h1 className="font-display text-[24px] leading-tight font-extrabold">
              {fa ? "مکالمه" : "Conversation"}
            </h1>
            <p className="mt-0.5 text-[13.5px] text-white/85" dir="ltr">
              Conversation Hub
            </p>
          </div>
          <span className="size-11 shrink-0" aria-hidden="true" />
        </div>
        <div
          dir="ltr"
          className="relative mx-auto mt-3 flex max-w-md items-end justify-between px-5"
        >
          <div
            dir={fa ? "rtl" : "ltr"}
            className="relative mb-14 text-start text-white"
          >
            <p className="font-display text-[22px] leading-[1.55] font-extrabold drop-shadow-[0_2px_8px_rgba(40,10,90,0.5)]">
              {fa ? (
                <>
                  صحبت کن،
                  <br />
                  تمرین کن،
                  <br />
                  مثل یک کره‌ای!
                </>
              ) : (
                <>
                  Speak,
                  <br />
                  practise,
                  <br />
                  like a Korean!
                </>
              )}
            </p>
            <span className="mt-2 block h-1 w-12 rounded-full bg-white/80" />
          </div>
          <div className="relative">
            <span
              className="absolute -top-3 left-1 z-10 grid h-10 w-14 place-items-center rounded-[18px] bg-white/90 text-[#8b5cf6] shadow-[0_8px_18px_-8px_rgba(40,10,90,0.5)]"
              aria-hidden="true"
            >
              <span className="text-[18px] leading-none font-black tracking-widest">
                •••
              </span>
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/vocab/robot.webp"
              alt=""
              aria-hidden="true"
              className="h-[190px] w-auto drop-shadow-[0_18px_24px_rgba(60,30,140,0.4)]"
            />
          </div>
        </div>
      </header>

      <div className="relative mx-auto -mt-12 max-w-2xl px-4">
        {/* Three ways to practise */}
        <div className="grid grid-cols-3 gap-2.5">
          <ModeCard
            href="/ai-hub/speak/free"
            primary
            title={fa ? "مکالمه آزاد" : "Free talk"}
            body={
              fa ? "گفت‌وگوی آزاد با هوش مصنوعی" : "Chat freely with the AI"
            }
            icon={<BubbleIcon />}
          />
          <ModeCard
            href="/ai-hub/speak/free?pick=1"
            tint="pink"
            title={fa ? "مکالمه موقعیتی" : "Situations"}
            body={fa ? "در موقعیت‌های واقعی زندگی" : "Real-life role-play"}
            icon={<PinIcon />}
          />
          <ModeCard
            href="/ai-hub/speak/lesson"
            tint="lilac"
            title={fa ? "تمرین‌های دروس" : "Lesson practice"}
            body={fa ? "مکالمه مرتبط با درس‌ها" : "Your lessons' dialogues"}
            icon={<BookIcon />}
          />
        </div>

        {/* Suggested topics */}
        <h2 className="mt-7 mb-3 flex items-center gap-2 font-display text-[18px] font-extrabold text-[#1e1b4b]">
          {fa ? "موضوعات پیشنهادی" : "Suggested topics"}{" "}
          <span aria-hidden="true">🔥</span>
        </h2>
        <div className="grid grid-cols-3 gap-2.5">
          {SUGGESTED.map((t) => (
            <Link
              key={t.en}
              href={`/ai-hub/speak/free?topic=${encodeURIComponent(t.en)}`}
              className="flex flex-col items-center gap-2 rounded-[22px] bg-white px-2 pt-4 pb-3 text-center shadow-[0_12px_26px_-18px_rgba(76,45,160,0.45)] ring-1 ring-[#efeaf8] transition active:scale-95"
            >
              <span
                className="text-[38px] leading-none drop-shadow-[0_6px_8px_rgba(60,30,120,0.18)]"
                aria-hidden="true"
              >
                {t.emoji}
              </span>
              <span className="text-[14px] font-bold text-[#1e1b4b]">
                {fa ? t.fa : t.en}
              </span>
              <span
                className="text-[#1e1b4b] rtl:rotate-180"
                aria-hidden="true"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          ))}
        </div>

        {/* Progress through the lesson conversations */}
        <Link
          href="/ai-hub/speak/lesson"
          className="mt-6 flex items-center gap-4 rounded-[24px] bg-white p-4 shadow-[0_14px_30px_-20px_rgba(76,45,160,0.5)] ring-1 ring-[#efeaf8]"
        >
          <Ring pct={pct} label={`${nf.format(pct)}٪`} fa={fa} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[17px] font-extrabold text-[#1e1b4b]">
              {fa ? "پیشرفت مکالمه" : "Conversation progress"}
            </p>
            <p className="mt-0.5 text-[14px] text-[#6b6a80]">
              {fa
                ? `${nf.format(hub.completed)} از ${nf.format(hub.total)} موضوع`
                : `${hub.completed} of ${hub.total} topics`}
              {hub.demo ? (fa ? " · نمونه" : " · sample") : ""}
            </p>
          </div>
          <span
            className="grid size-11 place-items-center rounded-2xl bg-[#f3eefc] text-[#7c4dff]"
            aria-hidden="true"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <rect x="4" y="12" width="4" height="8" rx="1.5" />
              <rect x="10" y="8" width="4" height="12" rx="1.5" />
              <rect x="16" y="4" width="4" height="16" rx="1.5" />
            </svg>
          </span>
        </Link>
      </div>
    </div>
  );
}

const GLASS =
  "grid size-11 shrink-0 place-items-center rounded-full bg-white/18 text-white ring-1 ring-white/30 backdrop-blur-md transition active:scale-95";

function ModeCard({
  href,
  title,
  body,
  icon,
  primary = false,
  tint,
}: {
  href: string;
  title: string;
  body: string;
  icon: ReactNode;
  primary?: boolean;
  tint?: "pink" | "lilac";
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-[176px] flex-col items-center gap-2 rounded-[24px] px-2 pt-5 pb-4 text-center transition active:scale-95 ${
        primary
          ? "bg-[linear-gradient(160deg,#a57bff_0%,#7c4dff_55%,#6a35e0_100%)] text-white shadow-[0_18px_34px_-14px_rgba(106,53,224,0.8)] ring-4 ring-[#c9b3ff]/50"
          : `${tint === "pink" ? "bg-[linear-gradient(180deg,#fff_0%,#fdeef6_100%)]" : "bg-[linear-gradient(180deg,#fff_0%,#f1ecfe_100%)]"} text-[#1e1b4b] shadow-[0_14px_30px_-20px_rgba(76,45,160,0.5)] ring-1 ring-[#efeaf8]`
      }`}
    >
      <span
        className={`grid size-12 place-items-center rounded-2xl ${primary ? "bg-white/18 text-white" : tint === "pink" ? "text-[#ec4899]" : "text-[#8b5cf6]"}`}
      >
        {icon}
      </span>
      <span className="text-[15px] font-extrabold">{title}</span>
      <span
        className={`text-[12.5px] leading-5 ${primary ? "text-white/85" : "text-[#6b6a80]"}`}
      >
        {body}
      </span>
    </Link>
  );
}

function Ring({ pct, label }: { pct: number; label: string; fa: boolean }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid size-[76px] shrink-0 place-items-center">
      <svg
        width="76"
        height="76"
        viewBox="0 0 76 76"
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="#ede7fb"
          strokeWidth="8"
        />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="url(#kf-ring)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
        <defs>
          <linearGradient id="kf-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a57bff" />
            <stop offset="1" stopColor="#6a35e0" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-[16px] font-extrabold text-[#1e1b4b]">
        {label}
      </span>
    </span>
  );
}

const svg = {
  width: 30,
  height: 30,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};
function BubbleIcon() {
  return (
    <svg {...svg}>
      <path d="M5 4.5h14A2.5 2.5 0 0 1 21.5 7v8a2.5 2.5 0 0 1-2.5 2.5h-7l-4.5 3.5v-3.5H5A2.5 2.5 0 0 1 2.5 15V7A2.5 2.5 0 0 1 5 4.5z" />
      <path d="M8 11h.01M12 11h.01M16 11h.01" strokeWidth="2.6" />
    </svg>
  );
}
function PinIcon() {
  return (
    <svg {...svg}>
      <path
        d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <circle cx="12" cy="10" r="2.5" />
      <path d="M4 20.5h16" />
    </svg>
  );
}
function BookIcon() {
  return (
    <svg {...svg}>
      <path
        d="M3 5.5C5.5 4.5 9 4.5 12 6.5c3-2 6.5-2 9-1v13c-2.5-1-6-1-9 .5-3-1.5-6.5-1.5-9-.5z"
        fill="currentColor"
        fillOpacity="0.15"
      />
      <path d="M12 6.5v13" />
    </svg>
  );
}
