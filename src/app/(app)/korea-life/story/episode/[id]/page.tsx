import type { Metadata } from "next";
import { StoryEpisodeReader } from "@/components/story/EpisodeReader";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.story.metaTitle, robots: { index: false } };
}

export default async function StoryEpisodePage({ params }: PageProps<"/korea-life/story/episode/[id]">) {
  const { id } = await params;
  return <StoryEpisodeReader key={id} episodeId={id} />;
}
