import type { Metadata } from "next";
import { MusicBrowseView } from "@/components/music/MusicBrowse";
import { getMessages } from "@/lib/i18n/server";
import { MUSIC_BROWSE, type MusicBrowse } from "@/lib/music/types";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.music.metaTitle, robots: { index: false } };
}

export default async function MusicBrowsePage({ searchParams }: PageProps<"/korea-life/music/browse">) {
  const params = await searchParams;
  const by = (MUSIC_BROWSE as readonly string[]).includes(String(params.by)) ? (params.by as MusicBrowse) : "all";
  const value = typeof params.v === "string" ? params.v : null;
  return <MusicBrowseView by={by} value={value} />;
}
