import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { AiPracticeView } from "./AiPracticeView";
import { getLocks } from "@/lib/locks/server";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.aiPractice.metaTitle, robots: NOINDEX };
}

/** AI Hub landing — the robot on its night-Seoul stage, with the practice modes as floating cards under it. Each mode lives at /ai-hub/<key>. */
export default async function AiHubPage() {
  const [unread, locks] = await Promise.all([getUnreadNotificationCount(), getLocks()]);
  const locked = (["chat", "speak", "listen", "shadow", "grammar"] as const).filter((k) => locks[`ai-${k}`]?.locked);
  return (
    // Full-bleed: undo the shell's page padding so the night scene reaches every edge, under the bottom nav too.
    <div className="-mx-4 -mt-6 -mb-32 min-h-dvh overflow-hidden bg-[linear-gradient(to_bottom,#000731,#060a2c_60%,#04071f)] pb-32">
      <AiPracticeView unread={unread > 0} locked={locked} />
    </div>
  );
}
