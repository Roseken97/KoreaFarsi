import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.life.metaTitle, robots: { index: false } };
}

import { LifeCategories } from "@/components/life/LifeViews";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";

export default async function LifeCategoriesPage() {
  const [images, videos] = await Promise.all([getCardImages(), getCardVideos()]);
  return <LifeCategories images={images} videos={videos} />;
}
