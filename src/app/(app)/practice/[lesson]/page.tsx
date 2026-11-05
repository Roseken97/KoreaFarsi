import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonIntro } from "@/components/practice/LessonIntro";
import { getMessages } from "@/lib/i18n/server";
import { getLesson } from "@/lib/practice/lessons";
import { getPracticeProgress } from "@/lib/practice/progress";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/practice/[lesson]">): Promise<Metadata> {
  const [{ lesson: key }, { m, locale }] = await Promise.all([params, getMessages()]);
  const lesson = getLesson(key);
  return { title: lesson ? (locale === "en" ? lesson.title.en : lesson.title.fa) : m.practice.metaTitle, robots: NOINDEX };
}

/** A practice lesson's cover page, with the button that starts (or resumes) its exercises. */
export default async function PracticeLessonPage({ params }: PageProps<"/practice/[lesson]">) {
  const { lesson: key } = await params;
  if (!getLesson(key)) notFound();
  const { progress } = await getPracticeProgress();
  return <LessonIntro lessonKey={key} progress={progress} />;
}
