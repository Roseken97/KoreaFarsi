import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.life.metaTitle, robots: { index: false } };
}

import { LifeBrowse } from "@/components/life/LifeViews";
import { LIFE_CATEGORIES, type LifeCategory } from "@/lib/life/types";

export default async function LifeBrowsePage({ searchParams }: PageProps<"/korea-life/life/browse">) {
  const p = await searchParams;
  const cat = (LIFE_CATEGORIES as readonly string[]).includes(String(p.cat)) ? (p.cat as LifeCategory) : null;
  return <LifeBrowse cat={cat} q={typeof p.q === "string" ? p.q : null} />;
}
