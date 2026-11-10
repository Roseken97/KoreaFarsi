import type { Metadata } from "next";
import { ShowView } from "@/components/podcast/ShowView";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.podcast.metaTitle, robots: { index: false } };
}

export default async function PodcastShowPage({ params }: PageProps<"/korea-life/podcast/show/[id]">) {
  const { id } = await params;
  return <ShowView id={id} />;
}
