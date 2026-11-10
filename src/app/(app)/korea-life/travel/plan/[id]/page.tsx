import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.travel.metaTitle, robots: { index: false } };
}

import { TravelPlanView } from "@/components/travel/TravelViews";

export default async function Page({ params }: PageProps<"/korea-life/travel/plan/[id]">) {
  const { id } = await params;
  return <TravelPlanView id={id} />;
}
