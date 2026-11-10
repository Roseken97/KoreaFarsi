import type { Metadata } from "next";
import { ShadowingView } from "@/components/shadowing/ShadowingView";
import { demoShadow } from "@/lib/ai-modes/demo";
import { getShadowingData } from "@/lib/shadowing/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Shadowing", robots: NOINDEX };

/** Shadowing: listen to a sentence in the video, repeat it aloud, then write it. */
export default async function ShadowingPage({ searchParams }: PageProps<"/ai-hub/shadow">) {
  const p = await searchParams;
  const real = await getShadowingData(typeof p.lesson === "string" ? p.lesson : null);
  const data = real.lesson && real.lesson.sentences.length > 0 ? real : demoShadow(real.signedIn);
  return <ShadowingView key={data.lesson?.id ?? "none"} data={data} />;
}
