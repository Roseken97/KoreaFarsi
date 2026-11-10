import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.culture.metaTitle, robots: { index: false } };
}

import { CultureCategories } from "@/components/culture/CultureViews";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";

export default async function CultureCategoriesPage() {
  const [images, videos] = await Promise.all([getCardImages(), getCardVideos()]);
  return <CultureCategories images={images} videos={videos} />;
}
