import Image from "next/image";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/PageHeader";
import { getMessages } from "@/lib/i18n/server";
import { DictionarySearch } from "./DictionarySearch";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.dictionaryPage.metaTitle, robots: NOINDEX };
}

/** Dictionary → search box that hands the word to Naver's Korean<->English dictionary in a new tab; no scraping/embedding (against Naver's terms and fragile). */
export default async function DictionaryPage() {
  const { m, locale } = await getMessages();
  const t = m.dictionaryPage;

  return (
    <div className="animate-fade-up">
      <PageHeader />
      <section className="relative overflow-hidden rounded-[24px] border border-[#e5efeb] bg-[radial-gradient(ellipse_at_20%_15%,#dff6ee,transparent_70%),linear-gradient(135deg,#f8f6ff,#fff)] px-4 py-3 text-center">
        <Image src="/ui-refresh/dict.svg" alt="" width={180} height={150} className="mx-auto h-[138px] w-auto"/>
        <p lang="ko" className="text-xs font-semibold text-teal-deep">사전</p>
        <h1 className="mt-1 font-display text-2xl font-bold">{t.title}</h1>
        <p className="mt-1 text-sm text-ink-soft">{locale === "en" ? "Search for the word you need" : "واژهٔ موردنظرت رو جستجو کن"}</p>
      </section>
      <DictionarySearch />
    </div>
  );
}
