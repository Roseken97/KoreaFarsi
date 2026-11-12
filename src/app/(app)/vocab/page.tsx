import type { Metadata } from "next";
import { VocabReview } from "@/components/vocab/VocabReview";
import { NOINDEX } from "@/lib/seo";
import { getReviewData } from "@/lib/vocab/queries";

export const metadata: Metadata = { title: "مرور واژگان", robots: NOINDEX };
export const dynamic = "force-dynamic";

/** Vocabulary review: the words of the lessons the learner finished, on a spaced-repetition schedule. */
export default async function VocabPage() {
  const data = await getReviewData();
  return <VocabReview data={data} />;
}
