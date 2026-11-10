import type { Metadata } from "next";
import { ListeningView } from "@/components/listening/ListeningView";
import { getListenData } from "@/lib/ai-modes/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Listening", robots: NOINDEX };

export default async function ListenPage({ searchParams }: PageProps<"/ai-hub/listen">) {
  const p = await searchParams;
  const data = await getListenData(typeof p.lesson === "string" ? p.lesson : null);
  return <ListeningView key={data.lesson?.id ?? "none"} data={data} />;
}
