import type { Metadata } from "next";
import { MusicPlaylistView } from "@/components/music/MusicBrowse";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.music.metaTitle, robots: { index: false } };
}

export default async function MusicPlaylistPage({ params }: PageProps<"/korea-life/music/playlist/[id]">) {
  const { id } = await params;
  return <MusicPlaylistView id={id} />;
}
