"use client";

import { useState } from "react";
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
  const [expanded, setExpanded] = useState(false);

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
            <h2 className="font-display text-lg font-semibold">{t.detail.resourcesTitle}</h2>
            <ResourcesTab resources={resources} locale={locale} />
          </section>

          <ButtonLink href={`/courses/${course.slug}/lessons`} variant="dark">
            {t.detail.lessonsCta}
            <ChevronIcon width={18} height={18} className="shrink-0 rtl:order-first" />
          </ButtonLink>
        </div>
      )}

      {tab === "reviews" && <ReviewsTab courseId={course.id} courseSlug={course.slug} reviews={reviews} currentUserId={currentUserId} locale={locale} />}
    </>
  );
}
