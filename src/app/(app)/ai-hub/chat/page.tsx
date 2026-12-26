import type { Metadata } from "next";
import { ChatBox } from "@/components/chat/ChatBox";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.aiPractice.sections.chat, robots: NOINDEX };
}

/** AI Hub → Chat: questions answered from KoreaFarsi's own sources. The free Korean conversation lives under Speaking. */
export default async function AiHubChatPage() {
  const { locale } = await getMessages();
  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <ChatBox mode="ask" title={locale === "en" ? "General chat" : "چت عمومی"} />
    </div>
  );
}
