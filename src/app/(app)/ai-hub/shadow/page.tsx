import type { Metadata } from "next";
import { ShadowingView } from "@/components/shadowing/ShadowingView";
import { getShadowingData } from "@/lib/shadowing/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Shadowing", robots: NOINDEX };

/** Shadowing: listen to a sentence in the video, repeat it aloud, then write it. */
export default async function ShadowingPage() {
  const data = await getShadowingData();
  return <ShadowingView data={data} />;
}
