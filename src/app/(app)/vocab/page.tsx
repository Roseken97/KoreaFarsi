import type { Metadata } from "next";
import { VocabHub } from "@/components/vocab/VocabHub";
import { NOINDEX } from "@/lib/seo";
import { getVocabHub } from "@/lib/vocab/queries";

export const metadata: Metadata = { title: "مرور لغات", robots: NOINDEX };
export const dynamic = "force-dynamic";

/** Vocabulary review home: progress and the ways into a review. */
export default async function VocabPage() {
  return <VocabHub data={await getVocabHub()} />;
}
