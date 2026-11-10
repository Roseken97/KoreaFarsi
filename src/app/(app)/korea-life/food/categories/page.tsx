import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.food.metaTitle, robots: { index: false } };
}

import { FoodCategories } from "@/components/food/FoodViews";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";

export default async function FoodCategoriesPage() {
  const [images, videos] = await Promise.all([getCardImages(), getCardVideos()]);
  return <FoodCategories images={images} videos={videos} />;
}
