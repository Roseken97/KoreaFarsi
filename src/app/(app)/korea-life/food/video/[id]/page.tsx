import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.food.metaTitle, robots: { index: false } };
}

import { FoodVideoView } from "@/components/food/FoodViews";

export default async function FoodVideoPage({ params }: PageProps<"/korea-life/food/video/[id]">) {
  const { id } = await params;
  return <FoodVideoView id={id} />;
}
