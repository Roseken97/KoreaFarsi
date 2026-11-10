import type { Metadata } from "next";
import { GrammarView } from "@/components/grammar/GrammarView";
import { getGrammarData } from "@/lib/ai-modes/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Grammar", robots: NOINDEX };

export default async function GrammarPage() {
  const data = await getGrammarData();
  return <GrammarView data={data} />;
}
