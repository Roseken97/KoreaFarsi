"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronIcon, PlayIcon, ShieldIcon } from "@/components/icons";
import { UNIT_ICONS } from "@/lib/courses/unitIcons";
import type { CourseLesson, CourseUnit } from "@/lib/courses/types";
import { isLessonUnlocked, type UnitWithLessons } from "@/lib/courses/types";
import { fmt, formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";

interface ExpandableLessonCardProps {
  lesson: CourseLesson & { unitTitle: string; unitTitleEn: string | null; unitIcon: CourseUnit["icon"] };
  unit: CourseUnit;
  units: UnitWithLessons[];
  progress: Record<string, boolean>;
  locale: Locale;
  courseSlug: string;
  unitColor: { badge: string; ring: string };
}

export function ExpandableLessonCard({
  lesson,
  unit,
  units,
  progress,
  locale,
  courseSlug,
  unitColor,
}: ExpandableLessonCardProps) {
  const { m } = useI18n();
  const [expanded, setExpanded] = useState(false);

  const isDone = Boolean(progress[lesson.id]);
  const unlocked = isLessonUnlocked(units, progress, lesson.id);
  const Icon = UNIT_ICONS[unit.icon ?? "book"];

  const title = locale === "en" ? lesson.title_en || lesson.title : lesson.title;
  const unitTitle = locale === "en" ? unit.title_en || unit.title : unit.title;
  const objectives = locale === "en" ? lesson.objectives_en || lesson.objectives : lesson.objectives;

  return (
    <div className={`rounded-card border transition ${expanded ? "border-teal-deep bg-surface shadow-lift" : "border-line bg-white shadow-soft"}`}>
      {/* Header */}
      <button
        onClick={() => unlocked && setExpanded(!expanded)}
        disabled={!unlocked}
        aria-expanded={expanded}
        className={`w-full px-4 py-3.5 flex items-center gap-3 transition ${!unlocked ? "cursor-not-allowed opacity-60" : ""}`}
      >
        {/* Unit badge */}
        <span className={`relative grid size-12 shrink-0 rotate-[-4deg] place-items-center overflow-hidden rounded-tl-2xl rounded-tr-lg rounded-br-2xl rounded-bl-lg text-white shadow-lift ${unitColor.badge}`}>
          <span className="absolute top-1.5 start-2 size-1.5 rounded-full bg-white/30" aria-hidden="true" />
          <span className="absolute end-2 bottom-1.5 size-1 rounded-full bg-white/20" aria-hidden="true" />
          <Icon width={18} height={18} className="relative rotate-[4deg]" />
        </span>

        {/* Content */}
        <div className="min-w-0 flex-1 text-start">
          <p className="text-xs font-medium text-ink-soft tracking-wide" dir="auto">
            {unitTitle}
          </p>
          <p className={`text-sm font-bold leading-snug mt-0.5 ${unlocked ? "text-ink" : "text-ink-faint"}`} dir="auto">
            {title}
          </p>
        </div>

        {/* Duration or lock icon */}
        <div className="flex shrink-0 items-center gap-2">
          {unlocked ? (
            <div className="flex flex-col items-end gap-1">
              <span className="text-xs font-medium text-ink-soft">
                {fmt(m.courses.detail.keyInfo.minutes, { n: formatNumber(lesson.duration_minutes, locale) })}
              </span>
              <ChevronIcon
                width={14}
                height={14}
                className={`text-ink-soft transition ${expanded ? "rotate-90" : "-rotate-90"} rtl:scale-x-[-1]`}
              />
            </div>
          ) : (
            <ShieldIcon width={16} height={16} className="text-ink-faint" />
          )}
        </div>
      </button>

      {/* Expanded content */}
      {expanded && unlocked && (
        <div className="border-t border-line px-4 py-3 space-y-3.5">
          {/* Progress indicator */}
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 w-3 rounded-full ${isDone ? unitColor.badge : "bg-line"}`}
                />
              ))}
            </div>
            <span className="text-xs font-medium text-ink-soft">
              {isDone ? m.courses.lesson.done : m.courses.detail.lessonCard.notStarted}
            </span>
          </div>

          {/* Learning outcomes (موارد آموزشی) */}
          {objectives && (
            <div>
              <h4 className="text-xs font-semibold text-ink-soft uppercase tracking-wide mb-2">
                {m.courses.detail.lessonCard.outcomes}
              </h4>
              <p className="text-[13px] leading-6 text-ink-faint whitespace-pre-wrap" dir="auto">
                {objectives}
              </p>
            </div>
          )}

          {/* Notes */}
          {lesson.notes && (
            <div>
              <h4 className="text-xs font-semibold text-ink-soft uppercase tracking-wide mb-2">
                {m.courses.lesson.tabs.notes}
              </h4>
              <p className="text-[13px] leading-6 text-ink-faint" dir="auto">
                {lesson.notes}
              </p>
            </div>
          )}

          {/* Action button */}
          <Link
            href={`/courses/${courseSlug}/lessons/${lesson.id}/start`}
            className="mt-3 flex items-center justify-center gap-2 rounded-card bg-teal-deep text-white font-medium text-sm py-2.5 px-4 hover:bg-teal-deep/90 transition"
          >
            <PlayIcon width={16} height={16} />
            {isDone ? m.courses.continueCta : m.courses.lesson.overview.startLesson}
          </Link>
        </div>
      )}
    </div>
  );
}
