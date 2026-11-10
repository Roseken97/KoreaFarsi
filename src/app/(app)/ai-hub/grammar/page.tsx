import type { Metadata } from "next";
import { GrammarView } from "@/components/grammar/GrammarView";
import { demoGrammar } from "@/lib/ai-modes/demo";
import { getGrammarData } from "@/lib/ai-modes/queries";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Grammar", robots: NOINDEX };

export default async function GrammarPage() {
  const real = await getGrammarData();
  const data = real.points.length > 0 ? real : demoGrammar(real.signedIn);
  return <GrammarView data={data} />;
}
