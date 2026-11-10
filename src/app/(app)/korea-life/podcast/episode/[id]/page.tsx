import type { Metadata } from "next";
import { EpisodeView } from "@/components/podcast/EpisodeView";
import { getMessages } from "@/lib/i18n/server";
import { getEpisodeComments } from "@/lib/podcast/queries";
import { getProfile } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.podcast.metaTitle, robots: { index: false } };
}

export default async function PodcastEpisodePage({ params }: PageProps<"/korea-life/podcast/episode/[id]">) {
  const { id } = await params;
  const [comments, profile] = await Promise.all([getEpisodeComments(id), getProfile()]);
  return <EpisodeView id={id} comments={comments} myName={profile?.name ?? ""} />;
}
