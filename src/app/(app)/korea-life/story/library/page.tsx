import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.story.metaTitle, robots: { index: false } };
}

import { StoryLibrary } from "@/components/story/StoryViews";

export default function StoryLibraryPage() {
  return <StoryLibrary />;
}
