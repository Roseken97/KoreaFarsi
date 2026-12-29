"use client";

import { courseMinutes, formatCourseDuration } from "@/lib/courses/duration";
import Link from "next/link";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useState } from "react";
import { BooksStackIcon, ChevronIcon, LayersIcon, PlayIcon, BookmarkIcon, PencilIcon } from "@/components/icons";
import { levelBucket, type LevelBucket, type Course, type UnitWithLessons } from "@/lib/courses/types";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { MESH, MESH_SHADOW, type MeshColor } from "@/lib/ui/mesh";

const LEVEL_MESH: Record<LevelBucket, MeshColor> = { beginner: "indigo", intermediate: "clay", advanced: "violet" };

interface ExpandableCourseCardProps {
  course: Course;
  lessonCount: number;
  units: UnitWithLessons[];
}

export function ExpandableCourseCard({ course, lessonCount, units }: ExpandableCourseCardProps) {
  const { m, locale } = useI18n();
  const t = m.courses;
  const [expanded, setExpanded] = useState(false);

  const title = locale === "en" ? course.title_en || course.title : course.title;
  const description = locale === "en" ? course.description_en || course.description : course.description;
  const meshColor = LEVEL_MESH[levelBucket(course.level) ?? "beginner"];

  // Calculate total course duration
  const totalDuration = courseMinutes(units.flatMap((unit) => unit.lessons));

  // Calculate progress (this could be based on completed lessons if that data is available)
  const completedLessons = 0; // TODO: Get from user progress data
  const progressPercentage = lessonCount > 0 ? (completedLessons / lessonCount) * 100 : 0;

  return (
    <div className="space-y-2">
      {/* Course Header Card — Link to course page */}
      <Link
        href={`/courses/${course.slug}`}
        className="block w-full transition hover:opacity-80"
      >
        <div className="flex items-center gap-4 rounded-2xl bg-surface py-3.5 pe-4 ps-3 shadow-soft">
          {course.cover_image_url || course.cover_video_url ? (
            <div className="relative size-[92px] shrink-0 overflow-hidden rounded-2xl bg-cream-deep">
              <CoverMedia image={course.cover_image_url} video={course.cover_video_url} sizes="92px" still />
            </div>
          ) : (
            <div
              style={{ backgroundImage: MESH[meshColor] }}
              className={`card-grain relative -my-1 -ms-2 grid size-[92px] shrink-0 rotate-[-4deg] place-items-center overflow-hidden rounded-tl-3xl rounded-tr-xl rounded-br-3xl rounded-bl-xl text-ink ${MESH_SHADOW[meshColor]}`}
            >
              <span className="absolute top-2.5 start-2.5 size-2 rounded-full bg-white/25" aria-hidden="true" />
              <span className="absolute end-2.5 bottom-2.5 size-1.5 rounded-full bg-white/20" aria-hidden="true" />
              <BooksStackIcon width={30} height={30} className="relative rotate-[4deg]" />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="truncate font-display text-base font-semibold text-ink" dir="auto">
                {title}
              </p>
              {description && (
                <p className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-ink-soft" dir="auto">
                  {description}
                </p>
              )}
            </div>

            {/* Meta Info: Lessons, Duration, Level */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink-faint flex-wrap">
                <LayersIcon width={13} height={13} />
                {fmt(t.lessonsCount, { n: formatNumber(lessonCount, locale) })}
                {totalDuration > 0 && (
                  <>
                    <span className="opacity-50">•</span>
                    <span>{formatCourseDuration(totalDuration, locale)}</span>
                  </>
                )}
                {course.level && (
                  <>
                    <span className="opacity-50">•</span>
                    {t.levels[levelBucket(course.level) ?? "beginner"] ?? course.level}
                  </>
                )}
              </p>

              {/* Progress Bar */}
              <div className="h-1.5 bg-cream-soft rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-teal-400 to-blue-500 transition-all duration-300"
                  style={{ width: `${Math.max(5, progressPercentage)}%` }}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.preventDefault();
              setExpanded(!expanded);
            }}
            className={`grid size-8 shrink-0 place-items-center rounded-full bg-cream-deep text-ink-faint hover:bg-cream-soft transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            aria-label={expanded ? "Hide lessons" : "Show lessons"}
          >
            <ChevronIcon width={16} height={16} className="rtl:-scale-x-100" />
          </button>
        </div>
      </Link>

      {/* Expanded Content - Lessons */}
      {expanded && (
        <div className="ps-4 space-y-1.5">
          {units.map((unit) => (
            <div key={unit.id} className="space-y-1">
              {/* Unit Title */}
              {units.length > 1 && (
                <p className="px-3 py-1.5 text-xs font-semibold text-ink-soft uppercase tracking-wide" dir="auto">
                  {locale === "en" ? unit.title_en || unit.title : unit.title}
                </p>
              )}

              {/* Lessons */}
              <div className="space-y-1">
                {unit.lessons.map((lesson) => {
                  const lessonTitle = locale === "en" ? lesson.title_en || lesson.title : lesson.title;
                  const contentIcon = lesson.content_type === "video" ? "video" : "text";
                  const hasMaterials = lesson.materials && lesson.materials.length > 0;

                  return (
                    <a
                      key={lesson.id}
                      href={`/courses/${course.slug}/lessons/${lesson.id}`}
                      className="group flex items-center gap-3 rounded-lg bg-cream-soft/50 px-3 py-2.5 text-sm transition hover:bg-cream-soft active:bg-cream-deep"
                    >
                      {/* Play Button / Content Type Icon */}
                      <div className="shrink-0">
                        {contentIcon === "video" ? (
                          <div className="flex size-8 items-center justify-center rounded-full bg-rose-100 text-rose-700 group-hover:bg-rose-200 transition">
                            <PlayIcon width={14} height={14} />
                          </div>
                        ) : (
                          <div className="flex size-8 items-center justify-center rounded-full bg-blue-100 text-blue-700 group-hover:bg-blue-200 transition">
                            <BookmarkIcon width={14} height={14} />
                          </div>
                        )}
                      </div>

                      {/* Lesson Title */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-ink font-medium" dir="auto">
                          {lessonTitle}
                        </p>
                      </div>

                      {/* Duration & Materials */}
                      <div className="flex items-center gap-2 shrink-0">
                        {hasMaterials && (
                          <div className="flex items-center justify-center text-amber-700" title="دارای تمرین">
                            <PencilIcon width={14} height={14} />
                          </div>
                        )}
                        {lesson.duration_minutes && (
                          <span className="text-xs text-ink-faint whitespace-nowrap">
                            {lesson.duration_minutes}′
                          </span>
                        )}
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
