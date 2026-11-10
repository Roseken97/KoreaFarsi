import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.travel.metaTitle, robots: { index: false } };
}

import { TravelTripView } from "@/components/travel/TravelViews";

export default async function Page({ params }: PageProps<"/korea-life/travel/trip/[id]">) {
  const { id } = await params;
  return <TravelTripView id={id} />;
}
