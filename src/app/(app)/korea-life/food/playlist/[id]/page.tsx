import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.food.metaTitle, robots: { index: false } };
}

import { FoodPlaylistView } from "@/components/food/FoodViews";

export default async function FoodPlaylistPage({ params }: PageProps<"/korea-life/food/playlist/[id]">) {
  const { id } = await params;
  return <FoodPlaylistView id={id} />;
}
