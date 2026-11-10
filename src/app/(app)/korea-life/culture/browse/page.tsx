import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.culture.metaTitle, robots: { index: false } };
}

import { CultureBrowse } from "@/components/culture/CultureViews";
import { CULTURE_CATEGORIES, type CultureCategory } from "@/lib/culture/types";

export default async function CultureBrowsePage({ searchParams }: PageProps<"/korea-life/culture/browse">) {
  const p = await searchParams;
  const cat = (CULTURE_CATEGORIES as readonly string[]).includes(String(p.cat)) ? (p.cat as CultureCategory) : null;
  return <CultureBrowse cat={cat} q={typeof p.q === "string" ? p.q : null} />;
}
