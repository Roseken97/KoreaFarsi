import type { Metadata } from "next";
import { PodcastLibrary } from "@/components/podcast/PodcastHome";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.podcast.library, robots: { index: false } };
}

export default function PodcastLibraryPage() {
  return <PodcastLibrary />;
}
