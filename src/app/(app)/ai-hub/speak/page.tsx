import type { Metadata } from "next";
import { SpeakingView } from "@/components/speaking/SpeakingView";
import { getSpeakData } from "@/lib/ai-modes/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Speaking", robots: NOINDEX };

export default async function SpeakPage({ searchParams }: PageProps<"/ai-hub/speak">) {
  const p = await searchParams;
  const data = await getSpeakData(typeof p.lesson === "string" ? p.lesson : null);
  return <SpeakingView key={data.topic?.id ?? "none"} data={data} />;
}
