import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.story.metaTitle, robots: { index: false } };
}

import { StoryBookView } from "@/components/story/StoryViews";

export default async function StoryBookPage({ params }: PageProps<"/korea-life/story/book/[id]">) {
  const { id } = await params;
  return <StoryBookView id={id} />;
}
