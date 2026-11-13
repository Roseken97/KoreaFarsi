import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VocabWord } from "@/components/vocab/VocabWord";
import { NOINDEX } from "@/lib/seo";
import { getVocabWord } from "@/lib/vocab/queries";

export const metadata: Metadata = { title: "لغت", robots: NOINDEX };
export const dynamic = "force-dynamic";

export default async function VocabWordPage({ params, searchParams }: PageProps<"/vocab/word/[id]">) {
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const w = await getVocabWord(id);
  if (!w) notFound();
  return <VocabWord w={w} initialTab={typeof p.tab === "string" ? p.tab : null} />;
}
