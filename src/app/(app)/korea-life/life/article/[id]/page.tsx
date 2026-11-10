import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.life.metaTitle, robots: { index: false } };
}

import { LifeArticleView } from "@/components/life/LifeViews";

export default async function LifeArticlePage({ params }: PageProps<"/korea-life/life/article/[id]">) {
  const { id } = await params;
  return <LifeArticleView id={id} />;
}
