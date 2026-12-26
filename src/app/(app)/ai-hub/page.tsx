import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { AiPracticeView } from "./AiPracticeView";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.aiPractice.hub.title, robots: NOINDEX };
}

/** AI Hub landing — the robot on its night-Seoul stage, with the practice modes as floating cards under it. Each mode lives at /ai-hub/<key>. */
export default async function AiHubPage() {
  const unread = await getUnreadNotificationCount();
  return (
    <div className="min-h-0 bg-white">
      <AiPracticeView unread={unread > 0} />
    </div>
  );
}
