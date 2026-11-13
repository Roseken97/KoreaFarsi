import type { Metadata } from "next";
import { ChatBox } from "@/components/chat/ChatBox";
import { SpeakTabs } from "@/components/speaking/SpeakTabs";
import { SpeakingView } from "@/components/speaking/SpeakingView";
import { demoSpeak } from "@/lib/ai-modes/demo";
import { getSpeakData } from "@/lib/ai-modes/queries";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Speaking", robots: NOINDEX };

/** Speaking: guided sentence prompts, or (?tab=talk, or a ?talk=… link from the vocabulary review) a free conversation with the AI. */
export default async function SpeakPage({ searchParams }: PageProps<"/ai-hub/speak">) {
  const p = await searchParams;
  const { locale } = await getMessages();
  const fa = locale !== "en";

  if (p.tab === "talk" || typeof p.talk === "string") {
    return (
      <div className="animate-fade-up mx-auto max-w-2xl">
        <ChatBox mode="talk" title={fa ? "مکالمه‌ی آزاد" : "Free conversation"} backHref="/ai-hub" tabs={<SpeakTabs active="talk" fa={fa} />} />
      </div>
    );
  }

  const real = await getSpeakData(typeof p.lesson === "string" ? p.lesson : null);
  const data = real.topic && real.topic.prompts.length > 0 ? real : demoSpeak(real.signedIn);
  return <SpeakingView key={data.topic?.id ?? "none"} data={data} tabs={<SpeakTabs active="prompts" fa={fa} />} />;
}
