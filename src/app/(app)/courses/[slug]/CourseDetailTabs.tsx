"use client";

import { useState } from "react";
import { SKILL_ICONS } from "@/lib/courses/skillIcons";
import { ChevronIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import type { CourseResource, CourseReview } from "@/lib/courses/types";
import type { CourseOutline } from "@/lib/courses/types";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { ResourcesTab } from "./ResourcesTab";
import { ReviewsTab } from "./ReviewsTab";

type Tab = "overview" | "reviews";

/** Step 1 of a course: general info and the course's resources, then a button into the lesson list (its own page). */
export function CourseDetailTabs({
  course,
  locale,
  description,
  resources,
  reviews,
  currentUserId,
}: {
  course: CourseOutline["course"];
  locale: Locale;
  description: string | null;
  resources: CourseResource[];
  reviews: CourseReview[];
  currentUserId: string | null;
}) {
  const { m } = useI18n();
  const t = m.courses;
  const [tab, setTab] = useState<Tab>("overview");

  return (
    <>
      <div className="mt-3 flex gap-1 rounded-full bg-surface p-1 shadow-soft">
        {(["overview", "reviews"] as Tab[]).map((key) => (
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
        <div className="mt-5 flex max-h-[min(42rem,calc(100dvh-16rem))] min-h-[18rem] flex-col overflow-hidden rounded-[24px] border border-line bg-surface shadow-[0_8px_24px_#7562aa12]">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [scrollbar-width:thin]">
            <section className="rounded-[20px] border border-[#e8e3f2] bg-[#fdfbff] p-3.5">
              <h2 className="font-display text-lg font-semibold">{t.detail.about}</h2>
              {description ? (
                <p className="mt-2 whitespace-pre-wrap text-[14px] leading-8 text-ink-soft" dir="auto">
                  {description}
                </p>
              ) : (
                <p className="mt-2 text-sm text-ink-faint">—</p>
              )}
            </section>

            {course.skills?.length > 0 && <section className="mt-4 rounded-[20px] border border-line bg-white p-3.5">
                <h2 className="font-display text-lg font-semibold">{locale === "en" ? "Course features" : "ویژگی‌های دوره"}</h2>
                <div className="mt-3 grid grid-cols-2 gap-2">{course.skills.map((skill,i)=>{const Icon=SKILL_ICONS[skill.icon];return <div key={i} className="flex items-center gap-2 rounded-[15px] border border-line bg-[#fbfaff] p-2 text-xs"><span className="grid size-8 shrink-0 place-items-center rounded-xl bg-indigo-soft text-indigo-deep">{Icon && <Icon width={17} height={17}/>}</span><span>{locale==="en"?skill.title_en||skill.title:skill.title}</span></div>})}</div>
              </section>}
              <section className="mt-4 rounded-[20px] border border-line bg-white p-3.5">
              <h2 className="font-display text-lg font-semibold">{t.detail.resourcesTitle}</h2>
              <ResourcesTab resources={resources} locale={locale} />
            </section>
          </div>

          <div className="shrink-0 border-t border-line/70 bg-surface/95 p-3 backdrop-blur">
            <ButtonLink href={`/courses/${course.slug}/lessons`} variant="dark" className="w-full">
              {t.detail.lessonsCta}
              <ChevronIcon width={18} height={18} className="shrink-0 rtl:order-first" />
            </ButtonLink>
          </div>
        </div>
      )}

      {tab === "reviews" && <ReviewsTab courseId={course.id} courseSlug={course.slug} reviews={reviews} currentUserId={currentUserId} locale={locale} />}
    </>
  );
}
