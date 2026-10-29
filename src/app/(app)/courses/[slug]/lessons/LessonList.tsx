"use client";

import { ShieldIcon } from "@/components/icons";
import { MotionCard } from "@/components/motion/MotionCard";
import { flattenLessons, isLessonUnlocked, type LessonKind, type UnitWithLessons } from "@/lib/courses/types";
import { LESSON_KIND_STYLES } from "@/lib/courses/lessonKinds";
import { UNIT_ICONS } from "@/lib/courses/unitIcons";
import { formatNumber, type Locale } from "@/lib/i18n/config";

// Each unit gets one identity color so its timeline ring and its lessons' badges read as one group.
const UNIT_COLORS = [
  { badge: "bg-violet", ring: "border-violet" },
  { badge: "bg-clay", ring: "border-clay" },
  { badge: "bg-indigo", ring: "border-indigo" },
  { badge: "bg-gold", ring: "border-gold" },
] as const;

export function LessonList({ courseSlug, units, progress, locale, emptyLabel, kindLabels, unlockAll = false }: { courseSlug: string; units: UnitWithLessons[]; progress: Record<string, boolean>; locale: Locale; emptyLabel: string; kindLabels: Record<LessonKind, string>; unlockAll?: boolean }) {
  if (units.length === 0) {
    return <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{emptyLabel}</p>;
  }

  const flat = flattenLessons(units);
  const firstOpenId = flat.find((l) => !progress[l.id])?.id ?? null;
  // Course-wide 1-based position, used by units whose icon is "number".
  const lessonNumber = new Map(flat.map((l, i) => [l.id, i + 1]));

  return (
    <div className="flex flex-col gap-6">
      {units.map((unit, unitIndex) => {
        const color = UNIT_COLORS[unitIndex % UNIT_COLORS.length];
        const iconKey = unit.icon ?? "book";
        const Icon = UNIT_ICONS[iconKey];
        return (
          <section key={unit.id}>
            <div className="mb-3 flex items-center gap-4">
              <span className={`size-4 shrink-0 rounded-full border-[3px] bg-surface ${color.ring}`} aria-hidden="true" />
              <h2 className="flex-1 font-display text-lg font-semibold" dir="auto">
                {locale === "en" ? unit.title_en || unit.title : unit.title}
              </h2>
            </div>
            <ul className="flex flex-col gap-4">
              {unit.lessons.map((lesson, i, arr) => {
                const isDone = Boolean(progress[lesson.id]);
                const isCurrent = !isDone && lesson.id === firstOpenId;
                const unlocked = unlockAll || isDone || isLessonUnlocked(units, progress, lesson.id);
                const litSegments = isDone ? 3 : isCurrent ? 1 : 0;
                // A lesson type, when set, overrides the unit's icon and color for this card.
                const kind = lesson.kind ? LESSON_KIND_STYLES[lesson.kind] : null;
                const badge = kind?.badge ?? color.badge;
                const BadgeIcon = kind?.icon ?? Icon;
                const rowClass = "flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-surface py-2.5 pe-4 ps-2.5 shadow-soft";
                const content = (
                  <>
                    <span
                      className={`relative -my-1 -ms-5 grid size-14 shrink-0 rotate-[-4deg] place-items-center overflow-hidden rounded-tl-2xl rounded-tr-lg rounded-br-2xl rounded-bl-lg text-white shadow-lift ${
                        unlocked ? badge : "bg-line"
                      }`}
                    >
                      <span className="absolute top-2 start-2.5 size-2 rounded-full bg-white/25" aria-hidden="true" />
                      <span className="absolute end-2.5 bottom-2.5 size-1.5 rounded-full bg-white/20" aria-hidden="true" />
                      {iconKey === "number" ? (
                        <span className="relative rotate-[4deg] font-display text-xl leading-none font-bold">{formatNumber(lessonNumber.get(lesson.id) ?? i + 1, locale)}</span>
                      ) : (
                        <BadgeIcon width={20} height={20} className="relative rotate-[4deg]" />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={`truncate text-[15px] font-bold ${unlocked ? "text-ink" : "text-ink-faint"}`} dir="auto">
                        {locale === "en" ? lesson.title_en || lesson.title : lesson.title}
                      </span>
                      {lesson.kind && <span className={`text-xs font-semibold ${unlocked ? kind?.text : "text-ink-faint"}`}>{kindLabels[lesson.kind]}</span>}
                    </span>
                    {unlocked ? (
                      <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                        {[0, 1, 2].map((s) => (
                          <span key={s} className={`h-1.5 w-4 rounded-full ${s < litSegments ? badge : "bg-line"}`} />
                        ))}
                      </div>
                    ) : (
                      <ShieldIcon width={16} height={16} className="shrink-0 text-ink-faint" />
                    )}
                  </>
                );
                return (
                  <li key={lesson.id} className="relative flex items-center gap-4">
                    {i < arr.length - 1 && <span className="absolute start-[7px] top-1/2 -bottom-4 w-px bg-line" aria-hidden="true" />}
                    <span className={`relative z-10 size-4 shrink-0 rounded-full border-[3px] bg-surface ${unlocked ? color.ring : "border-line"}`} aria-hidden="true" />
                    {unlocked ? (
                      <MotionCard href={`/courses/${courseSlug}/lessons/${lesson.id}`} tilt={false} className={rowClass}>
                        {content}
                      </MotionCard>
                    ) : (
                      <div className={`${rowClass} cursor-not-allowed opacity-70`} aria-disabled="true">
                        {content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
