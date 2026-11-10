import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.travel.metaTitle, robots: { index: false } };
}

import { TravelGuideView } from "@/components/travel/TravelViews";

export default async function Page({ params }: PageProps<"/korea-life/travel/guide/[id]">) {
  const { id } = await params;
  return <TravelGuideView id={id} />;
}
