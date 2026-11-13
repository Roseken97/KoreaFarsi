import type { Metadata } from "next";
import { LessonConversation } from "@/components/conversation/LessonConversation";
import { demoSpeak } from "@/lib/ai-modes/demo";
import { getSpeakData } from "@/lib/ai-modes/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Lesson conversation", robots: NOINDEX };

/** Conversation → lesson practice: the lesson's video and dialogue, its key words and phrases, then speaking practice. */
export default async function LessonConversationPage({ searchParams }: PageProps<"/ai-hub/speak/lesson">) {
  const p = await searchParams;
  const real = await getSpeakData(typeof p.lesson === "string" ? p.lesson : null);
  const data = real.topic && (real.topic.prompts.length > 0 || (real.topic.dialogue?.length ?? 0) > 0) ? real : demoSpeak(real.signedIn);
  return <LessonConversation key={data.topic?.id ?? "none"} data={data} />;
}
