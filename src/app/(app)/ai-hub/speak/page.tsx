import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConversationHub } from "@/components/conversation/ConversationHub";
import { demoConversationHub } from "@/lib/ai-modes/demo";
import { getConversationHub } from "@/lib/ai-modes/queries";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Conversation", robots: NOINDEX };

/** AI Hub → Conversation: free talk, situational role-play and the lessons' conversations, with suggested topics and progress. */
export default async function ConversationPage({ searchParams }: PageProps<"/ai-hub/speak">) {
  const p = await searchParams;
  // Older links: ?tab=talk opened free talk here, ?talk=… came from the vocabulary review.
  if (typeof p.talk === "string") redirect(`/ai-hub/speak/free?talk=${encodeURIComponent(p.talk)}`);
  if (p.tab === "talk") redirect("/ai-hub/speak/free");
  if (typeof p.lesson === "string") redirect(`/ai-hub/speak/lesson?lesson=${encodeURIComponent(p.lesson)}`);

  const [{ locale }, real] = await Promise.all([getMessages(), getConversationHub()]);
  const hub = real ?? demoConversationHub(false);
  return <ConversationHub hub={hub} fa={locale !== "en"} />;
}
