import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import { ApprovedCourseHeader } from "@/components/courses/ApprovedCourseHeader";
import "@/components/courses/approved-course-design.css";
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
    <div className="kf-course-design" data-kf-course-page="course-lessons"><div className="cl-page">
      <ApprovedCourseHeader title={t.lessons.title} backHref={`/courses/${slug}`} backLabel={courseTitle}/>
      <div className="ot-course-summary"><div><h2 dir="auto">{courseTitle}</h2><p>{t.lessons.subtitle}</p></div><div className="ot-count" aria-label={t.lessons.counterLabel}><ApprovedCourseArt name="count"/><b dir="ltr">{formatNumber(done,locale)} / {formatNumber(total,locale)}</b><small>{t.lessons.cards}</small></div></div>
      <LessonList courseSlug={slug} units={units} progress={progress} locale={locale} emptyLabel={t.empty} kindLabels={t.lessons.kinds} labels={t.lessons} unlockAll={outline.preview}/>
    </div></div>
  );
}
