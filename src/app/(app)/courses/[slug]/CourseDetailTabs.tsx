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

/**
 * Splits a course description into at most three parts for the About section: paragraphs when the text has
 * them, otherwise sentences grouped into three. Extra paragraphs fold into the last part.
 */
export function splitDescription(text: string, parts = 3): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
  const units = paragraphs.length > 1 ? paragraphs : clean.split(/(?<=[.!?؟。])\s+/).filter(Boolean);
  if (units.length <= 1) return [clean];
  // Spread the units evenly: the first groups take one extra unit when they don't divide exactly.
  const n = Math.min(parts, units.length);
  const base = Math.floor(units.length / n);
  const extra = units.length % n;
  const groups: string[] = [];
  let at = 0;
  for (let g = 0; g < n; g++) {
    const size = base + (g < extra ? 1 : 0);
    groups.push(units.slice(at, at + size).join(" "));
    at += size;
  }
  return groups;
}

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
  const parts = description ? splitDescription(description) : [];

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
            {parts.length > 0 ? (
              <div className="mt-4 flex flex-col gap-4">
                {parts.map((part, i) => (
                  <div key={i} className="relative rounded-2xl bg-surface p-5 shadow-soft">
                    <span aria-hidden="true" className="absolute inset-y-5 start-0 w-1 rounded-full bg-teal-deep/70" />
                    <p className="text-[15px] leading-7 text-ink-soft ps-3" dir="auto">
                      {part}
                    </p>
                  </div>
                ))}
              </div>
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
