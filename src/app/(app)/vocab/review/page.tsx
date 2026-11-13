import type { Metadata } from "next";
import { VocabSession } from "@/components/vocab/VocabSession";
import { NOINDEX } from "@/lib/seo";
import { getVocabSession } from "@/lib/vocab/queries";
import type { ReviewMode } from "@/lib/vocab/types";

export const metadata: Metadata = { title: "مرور لغات", robots: NOINDEX };
export const dynamic = "force-dynamic";

const MODES: ReviewMode[] = ["today", "hard", "saved", "all", "word"];

/** One review session (today's words, hard ones, saved ones, a mix, or one word). */
export default async function VocabReviewPage({ searchParams }: PageProps<"/vocab/review">) {
  const p = await searchParams;
  const mode = MODES.find((m) => m === p.mode) ?? "today";
  const data = await getVocabSession(mode, typeof p.id === "string" ? p.id : null);
  return <VocabSession key={`${mode}-${String(p.id ?? "")}`} data={data} />;
}
