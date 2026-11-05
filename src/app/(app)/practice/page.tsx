import type { Metadata } from "next";
import { PracticeHub } from "@/components/practice/PracticeHub";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { getPracticeProgress } from "@/lib/practice/progress";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.practice.metaTitle, robots: NOINDEX };
}

/** Interactive practice: the tracks and their lessons, with the learner's progress. */
export default async function PracticePage() {
  const [{ progress }, unread] = await Promise.all([getPracticeProgress(), getUnreadNotificationCount()]);
  return <PracticeHub progress={progress} unread={unread > 0} />;
}
