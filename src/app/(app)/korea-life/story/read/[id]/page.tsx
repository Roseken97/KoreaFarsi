import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.story.metaTitle, robots: { index: false } };
}

import { StoryReader } from "@/components/story/StoryViews";

export default async function StoryReadPage({ params }: PageProps<"/korea-life/story/read/[id]">) {
  const { id } = await params;
  return <StoryReader key={id} chapterId={id} />;
}
