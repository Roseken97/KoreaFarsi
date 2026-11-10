import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.life.metaTitle, robots: { index: false } };
}

import { LifePlaylistView } from "@/components/life/LifeViews";

export default async function LifePlaylistPage({ params }: PageProps<"/korea-life/life/playlist/[id]">) {
  const { id } = await params;
  return <LifePlaylistView id={id} />;
}
