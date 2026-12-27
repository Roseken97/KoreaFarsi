import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ApprovedCourseHeader } from "@/components/courses/ApprovedCourseHeader";
import "@/components/courses/approved-course-design.css";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { getCourseVideoUrl } from "@/lib/courses/actions";
import { getLessonWithCourse, isLessonBookmarked } from "@/lib/courses/queries";
import { flattenLessons, isLessonUnlocked, isPracticeOnly, lessonNumbers } from "@/lib/courses/types";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/server";
import { LessonView } from "./LessonView";
import { getStudioAvailability } from "@/lib/practice/studio/service";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; lessonId: string }> }): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const result = await getLessonWithCourse(slug, lessonId);
  return { title: result?.lesson.title ?? "Lesson", robots: NOINDEX };
}

/** Lesson page: video on top, then the lesson card with its parts as a connected path, then a quick button to the next lesson. */
export default async function LessonPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const [{ m, locale }, result] = await Promise.all([getMessages(), getLessonWithCourse(slug, lessonId)]);
  if (!result) notFound();
  const { outline, lesson } = result;
  const t = m.courses;
  const listHref = `/courses/${slug}/lessons`;
  const courseTitle = locale === "en" ? outline.course.title_en || outline.course.title : outline.course.title;

  if (!outline.hasAccess) {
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

  if (!outline.preview && !isLessonUnlocked(outline.units, outline.progress, lessonId)) {
    return (
      <div className="animate-fade-up max-w-2xl">
        <SubPageHeader title={courseTitle} backHref={listHref} backLabel={t.lessons.title} />
        <Notice>{t.lesson.locked}</Notice>
        <ButtonLink href={listHref} className="mt-4 w-auto! px-8">
          {t.lessons.title}
        </ButtonLink>
      </div>
    );
  }

  // Studio practice is only available after the server verifies this lesson's rule, approved source and bank.
  const studioAvailable = Boolean(await getStudioAvailability(slug, lessonId).catch(() => null));
  // A practice card that is only exercises has no lesson page of its own: straight into the practice.
  if (isPracticeOnly(lesson) && (lesson.practiceSmart || lesson.practiceManual || studioAvailable)) redirect(`/courses/${slug}/lessons/${lessonId}/practice`);

  const flat = flattenLessons(outline.units);
  const idx = flat.findIndex((l) => l.id === lessonId);
  const prev = idx > 0 ? flat[idx - 1] : null;
  const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
  const unit = outline.units.find((u) => u.lessons.some((l) => l.id === lessonId));

  const [video, bookmarked] = await Promise.all([lesson.video_path ? getCourseVideoUrl(lessonId) : Promise.resolve(null), isLessonBookmarked(lessonId)]);
  const objectivesText = locale === "en" ? lesson.objectives_en || lesson.objectives : lesson.objectives;
  const objectives = (objectivesText ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="kf-course-design" data-kf-course-page="course-lesson"><div className="cl-page cl-lesson-page">
      <ApprovedCourseHeader title={locale==="en"?lesson.title_en||lesson.title:lesson.title} backHref={listHref} backLabel={t.lessons.title}/>
      <LessonView
        lesson={lesson}
        courseSlug={slug}
        locale={locale}
        isDone={Boolean(outline.progress[lesson.id])}
        videoUrl={video?.ok ? video.url : null}
        videoError={video && !video.ok ? video.error : lesson.video_path ? null : "unavailable"}
        prevHref={prev ? `/courses/${slug}/lessons/${prev.id}` : null}
        nextHref={next ? `/courses/${slug}/lessons/${next.id}` : null}
        listHref={listHref}
        lessonNumber={lessonNumbers(flat).get(lessonId) ?? null}
        unitTitle={unit ? (locale === "en" ? unit.title_en || unit.title : unit.title) : ""}
        objectives={objectives}
        bookmarked={bookmarked}
        studioAvailable={studioAvailable}
      />
    </div></div>
  );
}
