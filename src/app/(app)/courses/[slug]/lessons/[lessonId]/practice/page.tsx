import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Player } from "@/components/practice/Player";
import { SectionTheme } from "@/components/theme/SectionTheme";
import { getLessonWithCourse } from "@/lib/courses/queries";
import { flattenLessons, isLessonUnlocked, lessonNumbers } from "@/lib/courses/types";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getPracticeStep } from "@/lib/practice/actions";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.practice.metaTitle, robots: NOINDEX };
}

/** A practice card's interactive exercises, full screen. Only for someone who may open the lesson; otherwise back to it. */
export default async function LessonPracticePage({ params }: PageProps<"/courses/[slug]/lessons/[lessonId]/practice">) {
  const { slug, lessonId } = await params;
  const [{ m, locale }, result] = await Promise.all([getMessages(), getLessonWithCourse(slug, lessonId)]);
  if (!result) notFound();
  const { outline, lesson } = result;
  const lessonHref = `/courses/${slug}/lessons/${lessonId}`;
  const open = outline.hasAccess && (outline.preview || isLessonUnlocked(outline.units, outline.progress, lessonId));
  if (!open || lesson.kind !== "practice" || lesson.exercises.length === 0) redirect(lessonHref);

  const flat = flattenLessons(outline.units);
  const idx = flat.findIndex((l) => l.id === lessonId);
  const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
  const number = lessonNumbers(flat).get(lessonId) ?? null;
  const title = locale === "en" ? lesson.title_en || lesson.title : lesson.title;
  const { stored, step } = await getPracticeStep(lessonId);

  return (
    <SectionTheme>
    <Player
      lessonId={lessonId}
      courseSlug={slug}
      exercises={lesson.exercises}
      label={number !== null ? fmt(m.practice.lessonLabel, { n: formatNumber(number, locale) }) : title}
      startStep={step}
      stored={stored}
      backHref={lessonHref}
      nextHref={next ? `/courses/${slug}/lessons/${next.id}` : null}
    />
    </SectionTheme>
  );
}
