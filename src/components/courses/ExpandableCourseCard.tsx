"use client";

import Image from "next/image";
import { useState } from "react";
import { BooksStackIcon, ChevronIcon, LayersIcon, PlayIcon, BookmarkIcon, PencilIcon } from "@/components/icons";
import { MotionCard } from "@/components/motion/MotionCard";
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

  return (
    <div className="space-y-2">
      {/* Course Header Card */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-start transition hover:opacity-80 focus:outline-none"
      >
        <div className="flex items-center gap-4 rounded-2xl bg-surface py-3.5 pe-4 ps-3 shadow-soft">
          {course.cover_image_url ? (
            <div className="relative size-[92px] shrink-0 overflow-hidden rounded-2xl bg-cream-deep">
              <Image src={course.cover_image_url} alt="" fill sizes="92px" className="object-cover" />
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
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold text-ink" dir="auto">
              {title}
            </p>
            {description && (
              <p className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-ink-soft" dir="auto">
                {description}
              </p>
            )}
            <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-ink-faint">
              <LayersIcon width={13} height={13} />
              {fmt(t.lessonsCount, { n: formatNumber(lessonCount, locale) })}
              {course.level && (
                <>
                  <span className="opacity-50">|</span>
                  {t.levels[levelBucket(course.level) ?? "beginner"] ?? course.level}
                </>
              )}
            </p>
          </div>
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-full bg-cream-deep text-ink-faint transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          >
            <ChevronIcon width={16} height={16} className="rtl:-scale-x-100" />
          </span>
        </div>
      </button>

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
                      className="flex items-center gap-3 rounded-lg bg-cream-soft/50 px-3 py-2 text-sm transition hover:bg-cream-soft active:bg-cream-deep"
                    >
                      {/* Content Type Icon */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        {contentIcon === "video" ? (
                          <div className="flex size-6 items-center justify-center rounded bg-rose-100 text-rose-700">
                            <PlayIcon width={12} height={12} />
                          </div>
                        ) : (
                          <div className="flex size-6 items-center justify-center rounded bg-blue-100 text-blue-700">
                            <BookmarkIcon width={12} height={12} />
                          </div>
                        )}
                        {hasMaterials && (
                          <div className="flex size-6 items-center justify-center rounded bg-amber-100 text-amber-700">
                            <PencilIcon width={12} height={12} />
                          </div>
                        )}
                      </div>

                      {/* Lesson Title & Duration */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-ink" dir="auto">
                          {lessonTitle}
                        </p>
                      </div>

                      {/* Duration */}
                      {lesson.duration_minutes && (
                        <span className="shrink-0 text-xs text-ink-faint">
                          {lesson.duration_minutes}m
                        </span>
                      )}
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
