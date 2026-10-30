"use client";

import { useState } from "react";
import { ShieldIcon } from "@/components/icons";
import { MotionCard } from "@/components/motion/MotionCard";
import { flattenLessons, isLessonUnlocked, type LessonKind, type UnitWithLessons } from "@/lib/courses/types";
import { LESSON_KIND_STYLES, LESSON_TONE_CYCLE } from "@/lib/courses/lessonKinds";
import { UNIT_ICONS } from "@/lib/courses/unitIcons";
import { formatNumber, type Locale } from "@/lib/i18n/config";

type Labels = { unitCount: string; collapseUnit: string; expandUnit: string };

/**
 * The course timeline: each unit is a node on one vertical line with its lessons hanging off it. A lesson card is a
 * white row led by a large tilted color badge; the color comes from the lesson type, or (without one) rotates per lesson.
 * Locked lessons turn grey with a shield. Units fold away with the chevron on their header.
 */
export function LessonList({
  courseSlug,
  units,
  progress,
  locale,
  emptyLabel,
  kindLabels,
  labels,
  unlockAll = false,
}: {
  courseSlug: string;
  units: UnitWithLessons[];
  progress: Record<string, boolean>;
  locale: Locale;
  emptyLabel: string;
  kindLabels: Record<LessonKind, string>;
  labels: Labels;
  unlockAll?: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  if (units.length === 0) {
    return <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{emptyLabel}</p>;
  }

  const flat = flattenLessons(units);
  const firstOpenId = flat.find((l) => !progress[l.id])?.id ?? null;
  // Course-wide 1-based position: numbers the "number" badges and rotates the colors of untyped lessons.
  const lessonNumber = new Map(flat.map((l, i) => [l.id, i + 1]));

  function toggle(unitId: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {units.map((unit, unitIndex) => {
        const iconKey = unit.icon ?? "book";
        const Icon = UNIT_ICONS[iconKey];
        const isOpen = !collapsed.has(unit.id);
        const done = unit.lessons.filter((l) => progress[l.id]).length;
        const isLastUnit = unitIndex === units.length - 1;
        return (
          <section key={unit.id} className="relative">
            {/* The timeline: one line down the start edge, through every node of this unit and on to the next one. */}
            {(isOpen || !isLastUnit) && unit.lessons.length + (isLastUnit ? 0 : 1) > 0 && (
              <span className={`absolute start-[17px] top-5 w-0.5 rounded-full bg-line ${isLastUnit ? "bottom-10" : "-bottom-6"}`} aria-hidden="true" />
            )}

            <div className="relative flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full border-4 border-surface bg-cream-deep shadow-soft" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-lg font-bold text-ink" dir="auto">
                  {locale === "en" ? unit.title_en || unit.title : unit.title}
                </h2>
                <p className="text-xs text-ink-faint">{labels.unitCount.replace("{done}", formatNumber(done, locale)).replace("{total}", formatNumber(unit.lessons.length, locale))}</p>
              </div>
              <button
                type="button"
                onClick={() => toggle(unit.id)}
                aria-expanded={isOpen}
                aria-label={isOpen ? labels.collapseUnit : labels.expandUnit}
                className="grid size-9 shrink-0 place-items-center rounded-full text-ink-faint transition hover:bg-cream-deep hover:text-ink"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${isOpen ? "" : "rotate-180"}`} aria-hidden="true">
                  <path d="m6 9.5 6 6 6-6" />
                </svg>
              </button>
            </div>

            {isOpen && (
              <ul className="mt-4 flex flex-col gap-4">
                {unit.lessons.map((lesson, i) => {
                  const number = lessonNumber.get(lesson.id) ?? i + 1;
                  const isDone = Boolean(progress[lesson.id]);
                  const isCurrent = !isDone && lesson.id === firstOpenId;
                  const unlocked = unlockAll || isDone || isLessonUnlocked(units, progress, lesson.id);
                  const litSegments = isDone ? 3 : isCurrent ? 1 : 0;
                  // A lesson type, when set, gives the card its own icon and color; otherwise the unit icon and the next color in turn.
                  const kind = lesson.kind ? LESSON_KIND_STYLES[lesson.kind] : null;
                  const tone = kind?.tone ?? LESSON_TONE_CYCLE[(number - 1) % LESSON_TONE_CYCLE.length];
                  const BadgeIcon = kind?.icon ?? Icon;
                  const rowClass = "flex min-h-[84px] min-w-0 flex-1 items-center gap-3 rounded-[22px] bg-surface pe-4 shadow-soft";
                  const content = (
                    <>
                      <span
                        className={`relative -my-1.5 -ms-1 grid h-[calc(100%+12px)] min-h-24 w-24 shrink-0 -skew-x-6 place-items-center self-stretch overflow-hidden rounded-[26px_18px_26px_18px] bg-linear-to-br text-white shadow-lift ${
                          unlocked ? tone.gradient : "from-line/50 to-line"
                        }`}
                      >
                        <span className="absolute -top-6 -start-5 size-16 rounded-full bg-white/15" aria-hidden="true" />
                        <span className="absolute top-3 end-4 size-1.5 rounded-full bg-white/40" aria-hidden="true" />
                        <span className="absolute bottom-4 start-4 size-2 rounded-full bg-white/25" aria-hidden="true" />
                        <span className="absolute end-3 bottom-3 size-1 rounded-full bg-white/35" aria-hidden="true" />
                        {iconKey === "number" && !kind ? (
                          <span className="relative skew-x-6 font-display text-2xl leading-none font-bold">{formatNumber(number, locale)}</span>
                        ) : (
                          <BadgeIcon width={24} height={24} className={`relative skew-x-6 ${unlocked ? "" : "opacity-80"}`} />
                        )}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-3">
                        <span className={`line-clamp-2 text-base leading-6 font-bold ${unlocked ? "text-ink" : "text-ink-faint"}`} dir="auto">
                          {locale === "en" ? lesson.title_en || lesson.title : lesson.title}
                        </span>
                        {lesson.kind && <span className={`text-xs font-semibold ${unlocked ? tone.text : "text-ink-faint"}`}>{kindLabels[lesson.kind]}</span>}
                      </span>
                      {unlocked ? (
                        <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                          {[0, 1, 2].map((s) => (
                            <span key={s} className={`h-2 w-4 rounded-full ${s < litSegments ? tone.solid : "bg-line"}`} />
                          ))}
                        </div>
                      ) : (
                        <ShieldIcon width={16} height={16} className="shrink-0 text-ink-faint" />
                      )}
                    </>
                  );
                  return (
                    <li key={lesson.id} className="relative flex items-center gap-3">
                      <span className="relative z-10 grid w-9 shrink-0 place-items-center" aria-hidden="true">
                        <span className={`grid size-6 place-items-center rounded-full border-2 bg-surface ${unlocked ? tone.ring : "border-line"}`}>
                          <span className={`size-2.5 rounded-full ${unlocked ? tone.solid : "bg-line"}`} />
                        </span>
                      </span>
                      {unlocked ? (
                        <MotionCard href={`/courses/${courseSlug}/lessons/${lesson.id}`} tilt={false} className={rowClass}>
                          {content}
                        </MotionCard>
                      ) : (
                        <div className={`${rowClass} cursor-not-allowed opacity-80`} aria-disabled="true">
                          {content}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
