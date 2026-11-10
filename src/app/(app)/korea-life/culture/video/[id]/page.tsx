import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.culture.metaTitle, robots: { index: false } };
}

import { CultureVideoView } from "@/components/culture/CultureViews";
import { getCultureComments } from "@/lib/culture/queries";
import { getProfile } from "@/lib/profile";

export default async function CultureVideoPage({ params }: PageProps<"/korea-life/culture/video/[id]">) {
  const { id } = await params;
  const [comments, profile] = await Promise.all([getCultureComments(id), getProfile()]);
  return <CultureVideoView id={id} comments={comments} myName={profile?.name ?? ""} />;
}
