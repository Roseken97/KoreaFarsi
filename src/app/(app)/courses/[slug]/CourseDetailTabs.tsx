"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronIcon, ShieldIcon } from "@/components/icons";
import { LessonCardBody, SegmentBar, TimelineDot, TimelineRail, lessonCardClass, lessonTone, litSegmentsFor } from "@/components/courses/LessonCard";
import { MotionCard } from "@/components/motion/MotionCard";
import { SKILL_ICONS } from "@/lib/courses/skillIcons";
import type { CourseResource, CourseReview, CourseSkill } from "@/lib/courses/types";
import { flattenLessons, isLessonUnlocked, type CourseOutline } from "@/lib/courses/types";
import { UNIT_ICONS } from "@/lib/courses/unitIcons";
import { fmt, formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { ResourcesTab } from "./ResourcesTab";
import { ReviewsTab } from "./ReviewsTab";

type Tab = "overview" | "lessons" | "resources" | "reviews";

export function CourseDetailTabs({
  course,
  units,
  progress,
  locale,
  description,
  total,
  done,
  resources,
  reviews,
  currentUserId,
}: {
  course: CourseOutline["course"];
  units: CourseOutline["units"];
  progress: CourseOutline["progress"];
  locale: Locale;
  description: string | null;
  total: number;
  done: number;
  resources: CourseResource[];
  reviews: CourseReview[];
  currentUserId: string | null;
}) {
  const { m } = useI18n();
  const t = m.courses;
  const [tab, setTab] = useState<Tab>("overview");
  const [expanded, setExpanded] = useState(false);

  const flat = flattenLessons(units);
  const firstOpenId = flat.find((l) => !progress[l.id])?.id ?? flat[0]?.id ?? null;

  function iconFor(unitId: string) {
    return UNIT_ICONS[units.find((u) => u.id === unitId)?.icon ?? "book"];
  }
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Fallback for courses created before skills were editable per-course (0015).
  const defaultSkills: CourseSkill[] = [
    { icon: "listening", title: t.detail.skills.listening.title },
    { icon: "reading", title: t.detail.skills.reading.title },
    { icon: "writing", title: t.detail.skills.writing.title },
    { icon: "speaking", title: t.detail.skills.speaking.title },
  ];
  const skills = course.skills && course.skills.length > 0 ? course.skills : defaultSkills;

  /**
   * Reference layout: a ringed dot on the course-wide vertical rail, then a
   * white card whose start edge is a blob-shaped tile in the lesson's own tone,
   * the title, and a 3-segment progress indicator (0/1/3 lit = open/current/done).
   */
  function LessonRow({ lesson }: { lesson: (typeof flat)[number] }) {
    const isDone = Boolean(progress[lesson.id]);
    const isCurrent = !isDone && lesson.id === firstOpenId;
    const unlocked = isDone || isLessonUnlocked(units, progress, lesson.id);
    const tone = lessonTone(flat.findIndex((l) => l.id === lesson.id));
    const content = (
      <LessonCardBody
        tone={tone}
        icon={iconFor(lesson.unit_id)}
        locked={!unlocked}
        title={locale === "en" ? lesson.title_en || lesson.title : lesson.title}
        trailing={
          unlocked ? (
            <SegmentBar tone={tone} lit={litSegmentsFor({ isDone, isCurrent })} />
          ) : (
            <ShieldIcon width={16} height={16} className="shrink-0 text-ink-faint" />
          )
        }
      />
    );
    return (
      <div className="flex items-center gap-3">
        <TimelineDot tone={tone} locked={!unlocked} />
        {unlocked ? (
          <MotionCard href={`/courses/${course.slug}/lessons/${lesson.id}`} tilt={false} className={lessonCardClass}>
            {content}
          </MotionCard>
        ) : (
          <div className={`${lessonCardClass} cursor-not-allowed opacity-75`} aria-disabled="true">
            {content}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Level header (reference): big percentage beside a segmented tick bar */}
      <section className="relative mt-4 overflow-hidden rounded-hero bg-surface px-5 py-4 shadow-soft">
        <span className="absolute -top-10 -end-8 size-24 rounded-full bg-cream-deep/70" aria-hidden="true" />
        <span className="absolute top-6 end-16 size-6 rounded-full bg-cream-deep/70" aria-hidden="true" />
        <div className="relative flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-soft">{t.detail.yourProgress}</p>
            <div className="mt-1 flex items-center gap-3">
              <span className="font-display text-4xl leading-none font-bold text-ink tabular-nums">{fmt(t.detail.percent, { n: formatNumber(percent, locale) })}</span>
              <span className="flex items-center gap-[5px]" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className={`h-6 w-[5px] rounded-full ${i < Math.round(percent / 10) ? "bg-ink" : "bg-line"}`} />
                ))}
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-faint">{fmt(t.progress, { done: formatNumber(done, locale), total: formatNumber(total, locale) })}</p>
          </div>
          {firstOpenId && (
            <Link href={`/courses/${course.slug}/lessons/${firstOpenId}`} className="shrink-0 rounded-full bg-teal-deep px-4 py-2 text-sm font-semibold text-white shadow-soft">
              {done > 0 ? t.continueCta : t.startCta}
            </Link>
          )}
        </div>
      </section>

      {/* Tabs (sketch callout #4): Overview / Lessons / Resources / Reviews — white track, saturated teal pill riding on top */}
      <div className="mt-4 flex gap-1 rounded-full bg-surface p-1 shadow-soft">
        {(["overview", "lessons", "resources", "reviews"] as Tab[]).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-full px-2 py-2 text-xs font-medium transition ${tab === key ? "bg-teal-deep text-white shadow-soft" : "text-ink-soft"}`}
          >
            {t.detail.tabs[key]}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="mt-5 flex flex-col gap-7">
          <section>
            <h2 className="font-display text-lg font-semibold">{t.detail.about}</h2>
            {description ? (
              <>
                <p className={`mt-2 text-[15px] leading-7 text-ink-soft ${expanded ? "" : "line-clamp-3"}`} dir="auto">
                  {description}
                </p>
                <button onClick={() => setExpanded((v) => !v)} className="mt-1 flex items-center gap-1 text-sm font-semibold text-teal-deep">
                  {expanded ? t.detail.readLess : t.detail.readMore}
                  <ChevronIcon width={14} height={14} className={`transition ${expanded ? "-rotate-90" : "rotate-90"} rtl:scale-x-[-1]`} />
                </button>
              </>
            ) : (
              <p className="mt-2 text-sm text-ink-faint">—</p>
            )}
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold">{t.detail.whatYouLearn}</h2>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {skills.map((skill, i) => {
                const Icon = SKILL_ICONS[skill.icon];
                const title = locale === "en" ? skill.title_en || skill.title : skill.title;
                return (
                  <div key={i} className="flex w-24 shrink-0 flex-col items-center gap-2 rounded-card bg-surface p-3 text-center shadow-soft">
                    <span className="grid size-9 place-items-center rounded-full bg-sage-soft text-teal-deep">
                      <Icon width={18} height={18} />
                    </span>
                    <span className="text-[12px] leading-4 font-semibold text-ink" dir="auto">
                      {title}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">{t.detail.courseContent}</h2>
              {flat.length > 3 && (
                <button onClick={() => setTab("lessons")} className="text-sm font-semibold text-teal-deep">
                  {t.detail.viewAllLessons} →
                </button>
              )}
            </div>
            {flat.length === 0 ? (
              <p className="mt-3 rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.empty}</p>
            ) : (
              <TimelineRail className="mt-3">
                <ul className="flex flex-col gap-4">
                  {flat.slice(0, 3).map((lesson) => (
                    <li key={lesson.id}>
                      <LessonRow lesson={lesson} />
                    </li>
                  ))}
                </ul>
              </TimelineRail>
            )}
          </section>
        </div>
      )}

      {tab === "lessons" && (
        <div className="mt-5 flex flex-col gap-6">
          {units.length === 0 ? (
            <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.empty}</p>
          ) : (
            units.map((unit) => {
              const isOpen = !collapsed[unit.id];
              const unitDone = unit.lessons.filter((l) => progress[l.id]).length;
              return (
                <TimelineRail key={unit.id}>
                  <button
                    type="button"
                    onClick={() => setCollapsed((c) => ({ ...c, [unit.id]: isOpen }))}
                    aria-expanded={isOpen}
                    className="relative flex w-full items-center gap-3 pb-4 text-start"
                  >
                    <span className="relative z-10 -ms-[5px] size-8 shrink-0 rounded-full border-4 border-line bg-cream-deep" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-xl font-bold text-ink" dir="auto">
                        {locale === "en" ? unit.title_en || unit.title : unit.title}
                      </span>
                      <span className="block text-xs text-ink-faint">{fmt(t.progress, { done: formatNumber(unitDone, locale), total: formatNumber(unit.lessons.length, locale) })}</span>
                    </span>
                    <ChevronIcon width={20} height={20} className={`shrink-0 text-ink-faint transition ${isOpen ? "rotate-90 rtl:-rotate-90" : ""}`} />
                  </button>
                  {isOpen && (
                    <ul className="flex flex-col gap-4 pb-2">
                      {unit.lessons.map((lesson) => (
                        <li key={lesson.id}>
                          <LessonRow lesson={{ ...lesson, unitTitle: unit.title, unitTitleEn: unit.title_en, unitIcon: unit.icon }} />
                        </li>
                      ))}
                    </ul>
                  )}
                </TimelineRail>
              );
            })
          )}
        </div>
      )}

      {tab === "resources" && <ResourcesTab resources={resources} locale={locale} />}
      {tab === "reviews" && <ReviewsTab courseId={course.id} courseSlug={course.slug} reviews={reviews} currentUserId={currentUserId} locale={locale} />}
    </>
  );
}
