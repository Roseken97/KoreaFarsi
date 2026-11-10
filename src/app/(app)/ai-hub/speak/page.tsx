import type { Metadata } from "next";
import { SpeakingView } from "@/components/speaking/SpeakingView";
import { demoSpeak } from "@/lib/ai-modes/demo";
import { getSpeakData } from "@/lib/ai-modes/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Speaking", robots: NOINDEX };

export default async function SpeakPage({ searchParams }: PageProps<"/ai-hub/speak">) {
  const p = await searchParams;
  const real = await getSpeakData(typeof p.lesson === "string" ? p.lesson : null);
  const data = real.topic && real.topic.prompts.length > 0 ? real : demoSpeak(real.signedIn);
  return <SpeakingView key={data.topic?.id ?? "none"} data={data} />;
}
