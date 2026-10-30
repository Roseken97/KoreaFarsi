import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LayersIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { getCourseOutline } from "@/lib/courses/queries";
import { completedCount, lessonCount } from "@/lib/courses/types";
import { formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/server";
import { LessonList } from "./LessonList";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.courses.lessons.title, robots: NOINDEX };
}

/** Step 2 of a course: every lesson card, in order. A card opens the lesson page (video + parts). */
export default async function CourseLessonsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ m, locale }, outline] = await Promise.all([getMessages(), getCourseOutline(slug)]);
  if (!outline) notFound();
  const { course, units, hasAccess, progress } = outline;
  const t = m.courses;
  const courseTitle = locale === "en" ? course.title_en || course.title : course.title;

  if (!hasAccess) {
    const user = await getCurrentUser();
    return (
      <div className="animate-fade-up max-w-2xl">
        <SubPageHeader title={courseTitle} backHref={`/courses/${slug}`} backLabel={courseTitle} />
        <Notice tone="error">{user ? t.lesson.errors.forbidden : t.lesson.errors.unauthenticated}</Notice>
        <ButtonLink href={user ? "/shop/bookstore" : "/auth/login"} className="mt-4 w-auto! px-8">
          {user ? t.getAccessCta : m.auth.login.submit}
        </ButtonLink>
      </div>
    );
  }

  const total = lessonCount(units);
  const done = completedCount(units, progress);

  return (
    <div className="animate-fade-up max-w-2xl">
      <SubPageHeader title={t.lessons.title} backHref={`/courses/${slug}`} backLabel={courseTitle} />
      <p className="text-sm text-ink-soft">{t.lessons.subtitle}</p>
      {/* Course name, then the lesson counter: completed first (right in RTL), total after (left in RTL). */}
      <div className="mt-4 mb-6 flex items-center justify-between gap-3">
        <p className="min-w-0 truncate font-display text-base font-semibold text-ink" dir="auto">
          {courseTitle}
        </p>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm shadow-soft" aria-label={t.lessons.counterLabel}>
          <LayersIcon width={16} height={16} className="text-ink-faint" />
          <span className="font-bold text-teal-deep">{formatNumber(done, locale)}</span>
          <span className="text-ink-faint">/</span>
          <span className="font-medium text-ink-soft">{formatNumber(total, locale)}</span>
          <span className="text-xs text-ink-soft">{t.detail.keyInfo.lessons}</span>
        </span>
      </div>
      <LessonList courseSlug={slug} units={units} progress={progress} locale={locale} emptyLabel={t.empty} kindLabels={t.lessons.kinds} labels={t.lessons} unlockAll={outline.preview} />
    </div>
  );
}
