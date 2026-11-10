import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.travel.metaTitle, robots: { index: false } };
}

import { TravelVideoView } from "@/components/travel/TravelViews";
import { getProfile } from "@/lib/profile";
import { getTravelComments } from "@/lib/travel/queries";

export default async function TravelVideoPage({ params }: PageProps<"/korea-life/travel/video/[id]">) {
  const { id } = await params;
  const [comments, profile] = await Promise.all([getTravelComments(id), getProfile()]);
  return <TravelVideoView id={id} comments={comments} myName={profile?.name ?? ""} />;
}
