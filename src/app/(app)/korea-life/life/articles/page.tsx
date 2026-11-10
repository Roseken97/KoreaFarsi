import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.life.metaTitle, robots: { index: false } };
}

import { LifeArticles } from "@/components/life/LifeViews";

const TABS = ["new", "popular", "viewed", "vlogs", "saved"] as const;

export default async function LifeArticlesPage({ searchParams }: PageProps<"/korea-life/life/articles">) {
  const p = await searchParams;
  const tab = (TABS as readonly string[]).includes(String(p.tab)) ? (p.tab as (typeof TABS)[number]) : null;
  return <LifeArticles tab={tab} />;
}
