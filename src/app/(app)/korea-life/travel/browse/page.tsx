import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.travel.metaTitle, robots: { index: false } };
}

import { TravelBrowse } from "@/components/travel/TravelViews";
import { TRAVEL_CATEGORIES, type TravelCategory } from "@/lib/travel/types";

export default async function Page({ searchParams }: PageProps<"/korea-life/travel/browse">) {
  const p = await searchParams;
  return <TravelBrowse cat={(TRAVEL_CATEGORIES as readonly string[]).includes(String(p.cat)) ? (p.cat as TravelCategory) : null} q={typeof p.q === "string" ? p.q : null} />;
}
