import type { Metadata } from "next";
import Link from "next/link";
import { AccountIcon } from "@/components/icons";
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
  const en = locale === "en";
  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <div className="mb-3 flex justify-end">
        <Link href="/ai-hub/profile" className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-violet shadow-soft">
          <AccountIcon width={17} height={17} />
          {en ? "Assistant profile" : "پروفایل دستیار"}
        </Link>
      </div>
      <ChatBox mode="ask" title="KoreaFarsi AI Chat" />
    </div>
  );
}
