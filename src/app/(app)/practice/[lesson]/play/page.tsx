import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlayGate } from "@/components/practice/PlayGate";
import { getMessages } from "@/lib/i18n/server";
import { getLesson } from "@/lib/practice/lessons";
import { getPracticeProgress } from "@/lib/practice/progress";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.practice.metaTitle, robots: NOINDEX };
}

/** The exercise player for one lesson. */
export default async function PracticePlayPage({ params }: PageProps<"/practice/[lesson]/play">) {
  const { lesson: key } = await params;
  if (!getLesson(key)) notFound();
  const { stored, progress } = await getPracticeProgress();
  return <PlayGate lessonKey={key} stored={stored} progress={progress} />;
}
