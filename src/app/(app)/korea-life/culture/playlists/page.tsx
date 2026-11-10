import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.culture.metaTitle, robots: { index: false } };
}

import { CulturePlaylists } from "@/components/culture/CultureViews";

export default function CulturePlaylistsPage() {
  return <CulturePlaylists />;
}
