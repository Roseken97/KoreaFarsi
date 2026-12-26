"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ComponentType, type SVGProps } from "react";
import { CheckIcon, ChevronIcon, DictionaryIcon, DownloadIcon, HeadphonesIcon, ImageIcon, PencilIcon, PlayIcon, ShieldIcon, TagIcon } from "@/components/icons";
import { HangulBreakdown } from "@/components/courses/HangulBreakdown";
import { HangulChart } from "@/components/courses/HangulChart";
import { VocabFlashcards } from "@/components/courses/VocabFlashcards";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { toggleLessonDone } from "@/lib/courses/actions";
import { partKind, type CourseLesson, type PartKind } from "@/lib/courses/types";
import { fmt, formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { playSound } from "@/lib/ui/sound";
import { TypeIcon } from "@/components/practice/TypeIcon";
import { EXERCISE_TYPES } from "@/lib/practice/exercises";
import { BookmarkButton } from "./BookmarkButton";
import { LessonMaterials } from "./LessonMaterials";
import { PartDisplay } from "./PartDisplay";

type VideoError = "unauthenticated" | "forbidden" | "unavailable" | "generic" | null;
type StepKey = "content" | "script" | "vocabulary" | "notes" | `part:${string}`;
const PART_ICONS: Record<PartKind, ComponentType<SVGProps<SVGSVGElement>>> = { video: PlayIcon, audio: HeadphonesIcon, image: ImageIcon, pdf: DownloadIcon, file: DownloadIcon };
type Step = { key: StepKey; title: string; subtitle: string; Icon: ComponentType<SVGProps<SVGSVGElement>> };

export function LessonView({
  lesson,
  courseSlug,
  locale,
  isDone,
  videoUrl,
  videoError,
  prevHref,
  nextHref,
  listHref,
  lessonNumber,
  unitTitle,
  objectives,
  bookmarked,
}: {
  lesson: CourseLesson;
  courseSlug: string;
  locale: Locale;
  isDone: boolean;
  videoUrl: string | null;
  videoError: VideoError;
  prevHref: string | null;
  nextHref: string | null;
  listHref: string;
  /** null for the introduction card, which has no number. */
  lessonNumber: number | null;
  unitTitle: string;
  objectives: string[];
  bookmarked: boolean;
}) {
  const { m } = useI18n();
  const router = useRouter();
  const [going, setGoing] = useState(false);
  const t = m.courses.lesson;
  const isSlides = lesson.content_type === "slides";
  const [slideIndex, setSlideIndex] = useState(0);
  const [done, setDone] = useState(isDone);
  const [pending, startTransition] = useTransition();
  const [activeIndex, setActiveIndex] = useState(0);
  const [unlockedIndex, setUnlockedIndex] = useState(0);
  // The lesson counts as studied once its last step has been finished (or it was already done before); only then can
  // it be marked done, which is what unlocks the next lesson card.
  const [lastSeen, setLastSeen] = useState(isDone);

  const script = locale === "en" ? lesson.script_en || lesson.script : lesson.script;
  const slide = lesson.slides[slideIndex];

  // A lesson with teacher-defined parts shows those; one without keeps the older fixed content.
  const partsMode = lesson.parts.length > 0;
  const steps: Step[] = partsMode
    ? lesson.parts.map((part, i) => {
        const kind = partKind(part.file_path);
        return { key: `part:${part.id}` as const, title: (locale === "en" ? part.title_en || part.title : part.title) || fmt(t.partLabel, { n: formatNumber(i + 1, locale) }), subtitle: part.file_path ? t.partKinds[kind] : t.partEmpty, Icon: PART_ICONS[kind] };
      })
    : [{ key: "content", title: isSlides ? t.tabs.slides : t.tabs.video, subtitle: t.pathHints.content, Icon: PlayIcon }];
  if (!partsMode && script) steps.push({ key: "script", title: t.tabs.script, subtitle: t.pathHints.script, Icon: PencilIcon });
  if (!partsMode && lesson.vocabulary.length > 0) {
    steps.push({ key: "vocabulary", title: t.tabs.vocabulary, subtitle: fmt(t.pathHints.vocabulary, { n: formatNumber(lesson.vocabulary.length, locale) }), Icon: TagIcon });
  }
  if (!partsMode && lesson.notes) steps.push({ key: "notes", title: t.tabs.notes, subtitle: t.pathHints.notes, Icon: DictionaryIcon });

  // Exercises only count on practice cards. A practice card with exercises is finished by finishing them (the player marks it done). A card that is only exercises
  // shows no video/slides area at all.
  const hasExercises = lesson.kind === "practice" && (!!lesson.practiceManual || !!lesson.practiceSmart);
  const exercisesOnly =
    hasExercises && !partsMode && !lesson.video_path && lesson.slides.length === 0 && !script && lesson.vocabulary.length === 0 && !lesson.notes;
  const exerciseTypes = EXERCISE_TYPES.filter((type) => lesson.exercises.some((e) => e.type === type));

  function toggle() {
    const next = !done;
    setDone(next);
    if (next) playSound("success");
    startTransition(async () => {
      const result = await toggleLessonDone(lesson.id, next, courseSlug);
      if (!result.ok) setDone(!next);
    });
  }

  /** The quick button: finishing the lesson unlocks the next one, so mark it done first, then move on. */
  async function goNext() {
    setGoing(true);
    if (!done) {
      const result = await toggleLessonDone(lesson.id, true, courseSlug).catch(() => ({ ok: false }));
      if (!result.ok) {
        setGoing(false);
        return;
      }
      setDone(true);
      playSound("success");
    }
    router.push(nextHref ?? listHref);
  }

  /** Called once the current step has actually been seen (video ended, last slide/flashcard, or the reader taps Next). */
  function advance() {
    if (activeIndex === steps.length - 1) {
      setLastSeen(true);
      return;
    }
    const next = activeIndex + 1;
    setUnlockedIndex((u) => Math.max(u, next));
    setActiveIndex(next);
  }

  const activeKey = steps[activeIndex].key;
  const isLastStep = activeIndex === steps.length - 1;
  const canFinish = hasExercises ? done : done || lastSeen;
  /** Under text and files with no end of their own: "Continue", or on the last step "I've finished this part". */
  const stepDone = (isLastStep && lastSeen) ? null : (
    <button onClick={advance} className="mt-4 flex items-center gap-1 text-sm font-semibold text-teal-deep">
      {isLastStep ? t.finishSection : t.continueSection}
      <ChevronIcon width={14} height={14} className="rtl:-scale-x-100" />
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Display — content switches to whichever step is active in the path below */}
      {partsMode && <PartDisplay key={activeKey} lessonId={lesson.id} part={lesson.parts[activeIndex]} isLastStep={isLastStep} finished={isLastStep && lastSeen} onFinished={advance} />}

      {activeKey === "content" && !exercisesOnly &&
        (isSlides ? (
          lesson.slides.length === 0 ? (
            <p className="rounded-card bg-surface p-4 text-sm text-ink-soft shadow-soft">{t.noSlides}</p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="min-h-64 rounded-card bg-surface p-6 shadow-soft">
                <h3 className="font-display text-xl font-semibold text-ink" dir="auto">
                  {locale === "en" ? slide.title_en || slide.title : slide.title}
                </h3>
                <p className="mt-3 text-[15px] leading-7 whitespace-pre-line text-ink-soft" dir="auto">
                  {locale === "en" ? slide.body_en || slide.body : slide.body}
                </p>
                {slide.chart && <HangulChart chart={slide.chart} />}
                {slide.ko && <HangulBreakdown word={slide.ko} className="mt-6" />}
              </div>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  disabled={slideIndex === 0}
                  className="grid size-9 place-items-center rounded-full border border-line text-ink-soft disabled:opacity-30"
                >
                  <ChevronIcon width={16} height={16} className="rotate-180 rtl:rotate-0" />
                </button>
                <div className="flex gap-1.5">
                  {lesson.slides.map((_, i) => (
                    <span key={i} className={`size-1.5 rounded-full ${i === slideIndex ? "bg-teal" : "bg-line"}`} />
                  ))}
                </div>
                <button
                  onClick={() => (slideIndex === lesson.slides.length - 1 ? advance() : setSlideIndex((i) => i + 1))}
                  disabled={slideIndex === lesson.slides.length - 1 && isLastStep && lastSeen}
                  className="grid size-9 place-items-center rounded-full border border-line text-ink-soft disabled:opacity-30"
                >
                  <ChevronIcon width={16} height={16} className="rtl:rotate-180" />
                </button>
              </div>
            </div>
          )
        ) : videoUrl ? (
          // Lesson videos are watched in the app only: no download item, no right-click / long-press menu, no picture-in-picture.
          <video
            src={videoUrl}
            controls
            controlsList="nodownload noremoteplayback"
            disablePictureInPicture
            disableRemotePlayback
            playsInline
            onContextMenu={(e) => e.preventDefault()}
            onEnded={advance}
            className="aspect-video w-full rounded-card bg-ink shadow-soft"
          />
        ) : (
          <div className="grid aspect-video w-full place-items-center rounded-card bg-cream-deep">
            <Notice tone={videoError === "generic" ? "error" : "info"}>
              {videoError === "unauthenticated" ? t.errors.unauthenticated : videoError === "forbidden" ? t.errors.forbidden : videoError === "generic" ? t.errors.generic : t.noVideo}
            </Notice>
            {/* Nothing to watch: don't leave the lesson unfinishable. */}
            {stepDone}
          </div>
        ))}

      {activeKey === "script" && (
        <div className="rounded-card bg-surface p-4 shadow-soft">
          <p className="text-[15px] leading-7 whitespace-pre-line text-ink-soft" dir="auto">
            {script || t.noScript}
          </p>
          {stepDone}
        </div>
      )}

      {activeKey === "vocabulary" && <VocabFlashcards entries={lesson.vocabulary} locale={locale} onFinished={isLastStep && lastSeen ? undefined : advance} />}

      {activeKey === "notes" && (
        <div className="rounded-card bg-surface p-4 shadow-soft">
          <p className="text-[15px] leading-7 whitespace-pre-line text-ink-soft" dir="auto">
            {lesson.notes || t.noNotes}
          </p>
          {stepDone}
        </div>
      )}

      {/* Lesson card: which lesson this is, its title and what it teaches */}
      <section className="rounded-card bg-surface p-4 shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-teal-deep" dir="auto">
              {[lessonNumber !== null ? fmt(t.overview.lessonLabel, { n: formatNumber(lessonNumber, locale) }) : null, unitTitle].filter(Boolean).join("  ›  ")}
            </p>
            {lesson.title_ko ? (
              <>
                <h1 lang="ko" className="mt-1 font-display text-xl leading-tight font-bold text-ink">
                  {lesson.title_ko}
                </h1>
                <p className="mt-0.5 text-sm text-ink-soft" dir="auto">
                  {locale === "en" ? lesson.title_en || lesson.title : lesson.title}
                </p>
              </>
            ) : (
              <h1 className="mt-1 font-display text-xl leading-tight font-bold text-ink" dir="auto">
                {locale === "en" ? lesson.title_en || lesson.title : lesson.title}
              </h1>
            )}
            {lesson.duration_minutes > 0 && (
              <p className="mt-1 text-xs text-ink-faint">{fmt(m.courses.detail.keyInfo.minutes, { n: formatNumber(lesson.duration_minutes, locale) })}</p>
            )}
          </div>
          <BookmarkButton lessonId={lesson.id} initialBookmarked={bookmarked} />
        </div>
        {objectives.length > 0 && (
          <div className="mt-3 rounded-field bg-sage-soft p-3">
            <p className="text-[13px] font-semibold text-ink">{t.overview.objectivesTitle}</p>
            <ul className="mt-1.5 flex flex-col gap-1 text-[13px] leading-6 text-ink-soft">
              {objectives.map((line, i) => (
                <li key={i} dir="auto">
                  • {line}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Learning path — vertical, connected; each box shows its own topic + details, next stays locked until the current one has been seen */}
      {/* Interactive exercises: opens the full-screen player; finishing them completes the card. */}
      {hasExercises && (
        <section className="relative overflow-hidden rounded-card bg-[radial-gradient(120%_120%_at_0%_0%,#5a2db0_0%,#2a1263_60%,#170a3d_100%)] p-4 text-white shadow-[0_18px_34px_-20px_rgba(60,20,140,0.9)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">{m.practice.sectionTitle}</h2>
              <p className="mt-0.5 text-[13px] text-white/70">
                {lesson.practiceSmart && lesson.practiceSet
                  ? locale === "en"
                    ? `3 stages · letters ${lesson.practiceSet.letters.join(" ")}`
                    : `۳ مرحله: آماده‌سازی، ترکیبی، چالش · حروف ${lesson.practiceSet.letters.join(" ")}`
                  : fmt(m.practice.sectionCount, { n: formatNumber(lesson.exercises.length, locale) })}
              </p>
            </div>
            {done && (
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#4ade80] to-[#16a34a]">
                <CheckIcon width={18} height={18} />
              </span>
            )}
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {exerciseTypes.map((type) => (
              <li key={type} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.08] py-1 ps-1 pe-3 text-[12px]">
                <span className="grid size-7 place-items-center rounded-full bg-white/10">
                  <TypeIcon type={type} size={18} />
                </span>
                {m.practice.types[type]}
              </li>
            ))}
          </ul>
          <Link
            href={`/courses/${courseSlug}/lessons/${lesson.id}/practice`}
            className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#c5a3ff] to-[#7b4bdc] text-[16px] font-bold text-white shadow-[0_10px_28px_-8px_rgba(150,100,255,0.75),inset_0_1px_0_rgba(255,255,255,0.45)] transition active:scale-[0.98]"
          >
            <PlayIcon width={16} height={16} />
            {m.practice.start}
          </Link>
        </section>
      )}

      {steps.length > 1 && !exercisesOnly && (
        <div>
          <p className="mb-2 text-xs font-semibold text-ink-faint">{t.pathTitle}</p>
          <div className="flex flex-col gap-3">
            {steps.map((step, i, arr) => {
              const locked = i > unlockedIndex;
              const passed = i < unlockedIndex;
              const current = i === activeIndex;
              const unlocked = !locked;
              const litSegments = passed ? 3 : current ? 1 : 0;
              const tones = [
                {solid:"bg-indigo",ring:"border-indigo"},
                {solid:"bg-clay",ring:"border-clay"},
                {solid:"bg-teal",ring:"border-teal"},
                {solid:"bg-sky",ring:"border-sky"},
                {solid:"bg-gold",ring:"border-gold"}
              ]; const tone = tones[i % tones.length];
              return (
                <div key={step.key} className="relative flex items-center gap-4">
                  {i < arr.length - 1 && <span className={`absolute start-[7px] top-1/2 -bottom-3 w-px border-s border-dashed ${passed ? tone.ring : "border-line"}`} aria-hidden="true" />}
                  <span
                    className={`relative z-10 size-4 shrink-0 rounded-full border-[3px] bg-surface ${unlocked ? tone.ring : "border-line"}`}
                    aria-hidden="true"
                  />
                  <button
                    onClick={() => !locked && setActiveIndex(i)}
                    disabled={locked}
                    className="flex min-h-[60px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-line/60 bg-surface py-2 pe-3 ps-2.5 text-start shadow-soft transition disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    <span
                      className={`relative -my-1 -ms-5 grid size-[46px] shrink-0 rotate-[-4deg] place-items-center overflow-hidden rounded-tl-2xl rounded-tr-lg rounded-br-2xl rounded-bl-lg text-white shadow-lift ${
                        unlocked ? tone.solid : "bg-line"
                      }`}
                    >
                      <span className="absolute top-2 start-2.5 size-2 rounded-full bg-white/25" aria-hidden="true" />
                      <span className="absolute end-2.5 bottom-2.5 size-1.5 rounded-full bg-white/20" aria-hidden="true" />
                      <step.Icon width={20} height={20} className="relative rotate-[4deg]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[15px] font-bold ${unlocked ? "text-ink" : "text-ink-faint"}`} dir="auto">
                        {step.title}
                      </span>
                      <span className="block truncate text-[12px] text-ink-faint" dir="auto">
                        {step.subtitle}
                      </span>
                    </span>
                    {unlocked ? (
                      <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                        {[0, 1, 2].map((s) => (
                          <span key={s} className={`h-1.5 w-4 rounded-full ${s < litSegments ? tone.solid : "bg-line"}`} />
                        ))}
                      </div>
                    ) : (
                      <ShieldIcon width={16} height={16} className="shrink-0 text-ink-faint" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {lesson.materials.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold text-ink-faint">{t.overview.materialsTitle}</h2>
          <LessonMaterials lessonId={lesson.id} materials={lesson.materials} locale={locale} />
        </section>
      )}

      {!canFinish && <p className="rounded-field bg-cream-deep px-4 py-3 text-[13px] leading-6 text-ink-soft">{hasExercises ? m.practice.finishExercisesFirst : t.finishAllFirst}</p>}

      <Button variant={done ? "secondary" : "primary"} onClick={toggle} disabled={pending || going || !canFinish} data-sound="off">
        <CheckIcon width={18} height={18} />
        {done ? t.markNotDone : t.markDone}
      </Button>

      <Button variant="dark" onClick={goNext} loading={going} disabled={!canFinish} data-sound="off">
        {nextHref ? t.nextCta : t.finishCta}
        <ChevronIcon width={16} height={16} className="rtl:rotate-180" />
      </Button>

      {prevHref && (
        <Link href={prevHref} className="flex items-center gap-1 self-start text-sm font-medium text-ink-soft hover:text-ink">
          <ChevronIcon width={16} height={16} className="rotate-180 rtl:rotate-0" />
          {t.prev}
        </Link>
      )}
    </div>
  );
}
