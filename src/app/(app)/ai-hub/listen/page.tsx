import type { Metadata } from "next";
import { ListeningView } from "@/components/listening/ListeningView";
import { demoListen } from "@/lib/ai-modes/demo";
import { getListenData } from "@/lib/ai-modes/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Listening", robots: NOINDEX };

export default async function ListenPage({ searchParams }: PageProps<"/ai-hub/listen">) {
  const p = await searchParams;
  const real = await getListenData(typeof p.lesson === "string" ? p.lesson : null);
  const data = real.lesson && real.lesson.questions.length > 0 ? real : demoListen(real.signedIn);
  return <ListeningView key={data.lesson?.id ?? "none"} data={data} />;
}
