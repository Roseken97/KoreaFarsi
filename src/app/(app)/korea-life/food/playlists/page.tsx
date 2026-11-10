import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.food.metaTitle, robots: { index: false } };
}

import { FoodPlaylists } from "@/components/food/FoodViews";

export default function FoodPlaylistsPage() {
  return <FoodPlaylists />;
}
