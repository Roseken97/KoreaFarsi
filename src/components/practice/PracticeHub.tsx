"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { BellIcon, CheckIcon, LockIcon } from "@/components/icons";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { usePracticeProgress } from "@/lib/practice/client";
import { TRACKS, trackLessons, type Lesson, type TrackKey } from "@/lib/practice/lessons";
import type { ProgressMap } from "@/lib/practice/progress-types";
import { GamepadIcon, PracticeScreen, Ring, glass, glassActive, roundButton } from "./ui";

export type LessonStatus = { lesson: Lesson; done: boolean; open: boolean; current: boolean; percent: number };

/** Each lesson's status in its track: finished, open (the previous one is finished), the one to do next, and how far in it is. */
export function lessonStatuses(lessons: Lesson[], progress: ProgressMap): LessonStatus[] {
  let previousDone = true;
  let currentFound = false;
  return lessons.map((lesson) => {
    const p = progress[lesson.key];
    const done = Boolean(p?.done);
    const open = previousDone;
    const current = open && !done && !currentFound;
    if (current) currentFound = true;
    previousDone = done;
    const percent = current && p ? Math.round((p.step / lesson.exercises.length) * 100) : done ? 100 : 0;
    return { lesson, done, open, current, percent };
  });
}

/**
 * The practice hub: a notched glass panel with the section's tracks as tabs, the open track's lessons on a
 * timeline (finished, in progress, locked), and the chapter's progress over a palace picture.
 */
export function PracticeHub({ progress: serverProgress, unread }: { progress: ProgressMap; unread: boolean }) {
  const { m, locale } = useI18n();
  const t = m.practice;
  const progress = usePracticeProgress(serverProgress);
  const [track, setTrack] = useState<TrackKey>("alphabet");
  const statuses = lessonStatuses(trackLessons(track), progress);
  const doneCount = statuses.filter((s) => s.done).length;
  const share = statuses.length ? doneCount / statuses.length : 0;
  const nf = (n: number) => formatNumber(n, locale);

  return (
    <PracticeScreen>
      <header className="flex items-center justify-between" dir="ltr">
        <span className="flex items-center gap-2">
          <LogoMark size={40} />
          <span className="flex flex-col leading-tight">
            <span className="text-[17px] font-bold">
              KoreaFarsi<sup className="text-[8px]">®</sup>
            </span>
            <span className="text-[12px] text-white/75">کوریافارسی</span>
          </span>
        </span>
        <Link href="/notifications" aria-label={t.notifications} className={`relative ${roundButton} rounded-2xl`}>
          <BellIcon width={22} height={22} />
          {unread && <span className="absolute top-2.5 end-2.5 size-2 rounded-full bg-[#ff6fdb] ring-2 ring-[#2a1263]" />}
        </Link>
      </header>

      {/* The panel, with a dome on top holding the controller. */}
      <section className="relative mt-12">
        <span className="absolute -top-9 left-1/2 z-10 grid size-[72px] -translate-x-1/2 place-items-center rounded-full border border-white/15 bg-gradient-to-b from-[#7b4bdc] to-[#4b2296] shadow-[0_0_30px_rgba(160,110,255,0.55)]">
          <GamepadIcon size={40} />
        </span>
        <div className={`${glass} rounded-[34px] bg-gradient-to-b from-[#5a2db0]/70 to-[#2c1468]/40 px-3.5 pt-12 pb-4`}>
          <h1 className="text-center text-[28px] font-black">{t.title}</h1>
          <p className="mt-1 text-center text-[14px] text-white/75">{t.subtitle}</p>

          <div role="tablist" className="mt-5 grid grid-cols-4 gap-2">
            {TRACKS.map((key) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={track === key}
                onClick={() => setTrack(key)}
                className={`h-11 rounded-full text-[14px] font-bold transition ${
                  track === key ? "bg-gradient-to-b from-white to-[#e7d9ff] text-[#3b1a86] shadow-[0_0_18px_rgba(200,170,255,0.6)]" : "bg-white/[0.08] text-white/85 hover:bg-white/15"
                }`}
              >
                {t.tracks[key]}
              </button>
            ))}
          </div>

          {statuses.length === 0 ? (
            <p className={`${glass} mt-5 px-5 py-10 text-center text-[14px] text-white/75`}>{t.soon}</p>
          ) : (
            <ol className="relative mt-5 flex flex-col gap-3">
              {/* The timeline down the reading-start side. */}
              <span className="absolute start-[19px] top-6 bottom-6 w-0.5 rounded-full bg-gradient-to-b from-[#b48cff] to-[#b48cff]/25" aria-hidden="true" />
              {statuses.map((s) => (
                <LessonRow key={s.lesson.key} status={s} label={fmt(t.lesson, { n: nf(s.lesson.number) })} locale={locale} lockedLabel={t.locked} nf={nf} />
              ))}
            </ol>
          )}

          {statuses.length > 0 && (
            <div className={`${glass} relative mt-5 flex min-h-[112px] items-center gap-4 overflow-hidden px-4`}>
              <Image src="/practice/palace.webp" alt="" width={600} height={300} unoptimized className="pointer-events-none absolute inset-y-0 end-0 h-full w-[52%] object-cover object-left rtl:-scale-x-100" />
              <Ring value={share} size={74} stroke={6}>
                <span className="text-[17px] font-black" dir="ltr">
                  {nf(Math.round(share * 100))}%
                </span>
              </Ring>
              <span className="relative">
                <span className="block text-[17px] font-bold">{t.chapterProgress}</span>
                <span className="mt-1 block text-[13px] text-white/70">{t.chapter[track]}</span>
              </span>
            </div>
          )}
        </div>
      </section>
    </PracticeScreen>
  );
}

const ICONS: Record<Lesson["icon"], string> = {
  intro: "/practice/lesson-intro.webp",
  listen: "/practice/lesson-listen.webp",
  speak: "/practice/lesson-speak.webp",
  write: "/practice/lesson-write.webp",
  combine: "/practice/lesson-combine.webp",
};

function LessonRow({ status, label, locale, lockedLabel, nf }: { status: LessonStatus; label: string; locale: string; lockedLabel: string; nf: (n: number) => string }) {
  const { lesson, done, open, current, percent } = status;
  const title = locale === "en" ? lesson.title.en : lesson.title.fa;
  const node = done ? (
    <span className="grid size-10 place-items-center rounded-full border-2 border-[#c9a6ff] bg-gradient-to-b from-[#9b6cf0] to-[#5b2db5] shadow-[0_0_12px_rgba(180,140,255,0.6)]">
      <CheckIcon width={18} height={18} />
    </span>
  ) : current ? (
    <span className="grid size-10 place-items-center rounded-full border-2 border-white bg-gradient-to-b from-[#a77bff] to-[#6a3bd0] shadow-[0_0_18px_rgba(200,160,255,0.85)]">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
      </svg>
    </span>
  ) : (
    <span className="grid size-10 place-items-center rounded-full border border-white/15 bg-[#3a1f78] text-white/80">
      <LockIcon width={16} height={16} />
    </span>
  );

  const body = (
    <>
      <span className="grid size-[60px] shrink-0 place-items-center">
        <Image src={ICONS[lesson.icon]} alt="" width={120} height={120} unoptimized className={`size-[60px] ${open ? "" : "opacity-80"}`} />
      </span>
      <span className="h-10 w-px shrink-0 bg-white/12" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-white/70">{label}</span>
        <span className="block text-[16px] leading-6 font-bold">{title}</span>
        {current && (
          <span className="mt-2 flex items-center gap-2">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
              <span className="block h-full rounded-full bg-gradient-to-r from-[#ff8ad8] to-white" style={{ width: `${percent}%` }} />
            </span>
            <span className="text-[13px] font-bold" dir="ltr">
              {nf(percent)}%
            </span>
          </span>
        )}
      </span>
      {done ? (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#4ade80] to-[#16a34a] shadow-[0_0_12px_rgba(74,222,128,0.6)]">
          <CheckIcon width={18} height={18} />
        </span>
      ) : !open ? (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white/70">
          <LockIcon width={16} height={16} />
        </span>
      ) : null}
    </>
  );

  const rowClass = `flex min-h-[88px] min-w-0 flex-1 items-center gap-3 px-3.5 py-3 ${current ? glassActive : glass}`;
  return (
    <li className="relative flex items-center gap-3">
      <span className="relative z-10 shrink-0">{node}</span>
      {open ? (
        <Link href={`/practice/${lesson.key}`} className={`${rowClass} transition hover:brightness-110`}>
          {body}
        </Link>
      ) : (
        <div className={`${rowClass} opacity-85`} aria-disabled="true" title={lockedLabel}>
          {body}
        </div>
      )}
    </li>
  );
}
