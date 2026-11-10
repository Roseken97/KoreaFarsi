import type { Metadata } from "next";
import { PodcastHome } from "@/components/podcast/PodcastHome";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.podcast.metaTitle, robots: { index: false } };
}

export default async function PodcastPage({ searchParams }: PageProps<"/korea-life/podcast">) {
  const params = await searchParams;
  return <PodcastHome openEpisode={typeof params.ep === "string" ? params.ep : null} />;
}
