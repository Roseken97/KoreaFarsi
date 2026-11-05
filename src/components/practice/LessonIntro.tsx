"use client";

import Image from "next/image";
import Link from "next/link";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { usePracticeProgress } from "@/lib/practice/client";
import { getLesson, trackLessons, type ExerciseType } from "@/lib/practice/lessons";
import type { ProgressMap } from "@/lib/practice/progress-types";
import { lessonStatuses } from "./PracticeHub";
import { TypeIcon } from "./TypeIcon";
import { BackArrow, MixedText, PillLink, PracticeScreen, glass, roundButton } from "./ui";

const TYPE_ORDER: ExerciseType[] = ["listen", "speak", "write", "combine", "meaning", "quiz"];

/** A lesson's cover: its place in the track, the letter it's about, what it teaches and which exercises it has. */
export function LessonIntro({ lessonKey, progress: serverProgress }: { lessonKey: string; progress: ProgressMap }) {
  const { m, locale } = useI18n();
  const t = m.practice;
  const progress = usePracticeProgress(serverProgress);
  const lesson = getLesson(lessonKey)!;
  const statuses = lessonStatuses(trackLessons(lesson.track), progress);
  const status = statuses.find((s) => s.lesson.key === lessonKey)!;
  const types = TYPE_ORDER.filter((type) => lesson.exercises.some((e) => e.type === type));
  const step = progress[lessonKey]?.step ?? 0;
  const nf = (n: number) => formatNumber(n, locale);

  return (
    <PracticeScreen>
      <header className="flex items-center justify-between">
        <Link href="/practice" aria-label={t.back} className={roundButton}>
          <BackArrow />
        </Link>
        <span className="text-[13px] text-white/70">{fmt(t.lesson, { n: nf(lesson.number) })}</span>
        <span className="size-11" />
      </header>

      <h1 className="mt-3 text-center text-[26px] font-black">{locale === "en" ? lesson.title.en : lesson.title.fa}</h1>

      {/* Where this lesson sits in its track. */}
      <ol className="mx-auto mt-4 flex w-[78%] items-center" aria-hidden="true">
        {statuses.map((s, i) => (
          <li key={s.lesson.key} className={`flex items-center ${i < statuses.length - 1 ? "flex-1" : ""}`}>
            {s.lesson.key === lessonKey ? (
              <span className="grid size-7 place-items-center rounded-full bg-white text-[#5b2db5] shadow-[0_0_14px_rgba(220,190,255,0.9)]">
                <svg width="11" height="11" viewBox="0 0 24 24">
                  <path d="M6 3.5v17l15-8.5z" fill="currentColor" />
                </svg>
              </span>
            ) : (
              <span className={`grid size-5 place-items-center rounded-full ${s.done ? "bg-[#b48cff]" : "bg-white/25"}`}>
                {s.done && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                )}
              </span>
            )}
            {i < statuses.length - 1 && <span className={`h-0.5 flex-1 ${s.done ? "bg-[#b48cff]" : "bg-white/20"}`} />}
          </li>
        ))}
      </ol>

      {/* The letter, on two tilted glass tiles. */}
      <div className="relative mx-auto mt-8 h-36 w-40">
        <span className="absolute inset-x-6 top-4 bottom-0 rotate-[-10deg] rounded-[26px] bg-gradient-to-br from-[#a77bff] to-[#6a3bd0] opacity-70" aria-hidden="true" />
        <span lang="ko" className="absolute inset-x-5 top-0 bottom-3 grid rotate-[6deg] place-items-center rounded-[26px] border border-white/40 bg-gradient-to-br from-white to-[#dccbff] text-[64px] leading-none font-black text-[#5b2db5] shadow-[0_14px_30px_-10px_rgba(120,70,230,0.8)]">
          {lesson.showcase}
        </span>
      </div>

      <p className="mx-auto mt-6 max-w-[22rem] text-center text-[15px] leading-7 text-white/85"><MixedText text={locale === "en" ? lesson.intro.en : lesson.intro.fa} />
      </p>

      <section className={`${glass} mt-6 px-4 py-4`}>
        <h2 className="text-center text-[15px] font-bold">{t.exercisesTitle}</h2>
        <ul className="mt-4 grid grid-cols-3 gap-y-4">
          {types.map((type) => (
            <li key={type} className="flex flex-col items-center gap-1.5">
              <span className="grid size-14 place-items-center rounded-2xl border border-white/10 bg-gradient-to-b from-white/20 to-white/5">
                <TypeIcon type={type} />
              </span>
              <span className="text-[13px] text-white/85">{t.types[type]}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        {status.open ? (
          <PillLink href={`/practice/${lessonKey}/play`}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 3.5v17l15-8.5z" fill="currentColor" />
            </svg>
            {step > 0 && !status.done ? t.resume : t.start}
          </PillLink>
        ) : (
          <p className="text-center text-[14px] text-white/75">{t.locked}</p>
        )}
      </div>

      <Image src="/practice/palace.webp" alt="" width={600} height={300} unoptimized className="pointer-events-none mx-auto mt-8 w-full max-w-sm opacity-85 [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,black_55%,transparent_100%)]" />
    </PracticeScreen>
  );
}
