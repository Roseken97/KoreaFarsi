import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.life.metaTitle, robots: { index: false } };
}

import { LifeVideoView } from "@/components/life/LifeViews";
import { getLifeComments } from "@/lib/life/queries";
import { getProfile } from "@/lib/profile";

export default async function LifeVideoPage({ params }: PageProps<"/korea-life/life/video/[id]">) {
  const { id } = await params;
  const [comments, profile] = await Promise.all([getLifeComments(id), getProfile()]);
  return <LifeVideoView id={id} comments={comments} myName={profile?.name ?? ""} />;
}
