import type { Metadata } from "next";
import { VocabWords } from "@/components/vocab/VocabWords";
import { NOINDEX } from "@/lib/seo";
import { getVocabWords } from "@/lib/vocab/queries";

export const metadata: Metadata = { title: "همه لغات", robots: NOINDEX };
export const dynamic = "force-dynamic";

export default async function VocabWordsPage({ searchParams }: PageProps<"/vocab/words">) {
  const [p, d] = await Promise.all([searchParams, getVocabWords()]);
  return <VocabWords words={d.words} signedIn={d.signedIn} initial={typeof p.filter === "string" ? p.filter : null} />;
}
