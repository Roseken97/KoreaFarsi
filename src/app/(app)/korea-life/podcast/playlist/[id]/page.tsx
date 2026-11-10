import type { Metadata } from "next";
import { PodcastPlaylistView } from "@/components/podcast/PodcastHome";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.podcast.metaTitle, robots: { index: false } };
}

export default async function PodcastPlaylistPage({ params }: PageProps<"/korea-life/podcast/playlist/[id]">) {
  const { id } = await params;
  return <PodcastPlaylistView id={id} />;
}
