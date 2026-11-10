import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.culture.metaTitle, robots: { index: false } };
}

import { CulturePlaylistView } from "@/components/culture/CultureViews";

export default async function CulturePlaylistPage({ params }: PageProps<"/korea-life/culture/playlist/[id]">) {
  const { id } = await params;
  return <CulturePlaylistView id={id} />;
}
