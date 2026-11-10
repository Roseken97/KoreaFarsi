import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.travel.metaTitle, robots: { index: false } };
}

import { TravelGuides } from "@/components/travel/TravelViews";
import { GUIDE_KINDS, type GuideKind } from "@/lib/travel/types";

export default async function Page({ searchParams }: PageProps<"/korea-life/travel/guides">) {
  const p = await searchParams;
  return <TravelGuides kind={(GUIDE_KINDS as readonly string[]).includes(String(p.kind)) ? (p.kind as GuideKind) : null} />;
}
