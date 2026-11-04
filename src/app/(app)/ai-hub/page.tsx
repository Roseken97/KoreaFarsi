import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { AiPracticeView } from "./AiPracticeView";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.aiPractice.metaTitle, robots: NOINDEX };
}

/** AI Hub landing — the robot on its night-Seoul stage, with the practice modes as floating cards under it. Each mode lives at /ai-hub/<key>. */
export default async function AiHubPage() {
  const unread = await getUnreadNotificationCount();
  return (
    // Full-bleed: undo the shell's page padding so the night scene reaches every edge, under the bottom nav too.
    <div className="-mx-4 -mt-6 -mb-32 min-h-dvh overflow-hidden bg-[radial-gradient(120%_70%_at_50%_30%,#5a2bb0_0%,#3a1a86_38%,#24105a_70%,#160a3a_100%)] pb-32">
      <AiPracticeView unread={unread > 0} />
    </div>
  );
}
