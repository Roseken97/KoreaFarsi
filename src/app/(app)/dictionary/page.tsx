import type { Metadata } from "next";
import "@/components/approved-dlgn/approved.css";
import { getMessages } from "@/lib/i18n/server";
import { DictionarySearch } from "./DictionarySearch";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.dictionaryPage.metaTitle, robots: NOINDEX };
}

/** Dictionary → search box that hands the word to Naver's Korean<->English dictionary in a new tab; no scraping/embedding (against Naver's terms and fragile). */
export default async function DictionaryPage() {
  const { m } = await getMessages();
  const t = m.dictionaryPage;

  return (
    <div className="kf-approved-dlgn" data-page="dictionary">
      <div className="kf-section-title">{t.title}</div>
      <DictionarySearch />
    </div>
  );
}
