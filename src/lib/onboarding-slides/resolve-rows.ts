import type { Locale } from "@/lib/i18n/config";
import { DEFAULT_SLIDES, defaultSlides } from "./defaults";
import type { OnboardingSlide, OnboardingSlideRow } from "./types";

/**
 * Historical built-in editor seeds still exist in production. Recognize them by the full Persian
 * title/body plus expected Korean badge and color, only when no custom media is set. This is a
 * read-time compatibility mapping, not a database write or a blanket override of admin content.
 * Intentionally leave newly edited/custom media, translations, slide order and flags intact.
 */
const PRIOR_SEEDS = [
  ["دوره‌های تخصصی چهار مهارت زبان","توی بخش دوره‌ها، سرفصل‌ها و مسیر یادگیری رو ببین: شنیدن، صحبت‌کردن، خواندن و نوشتن.","한국어","peach"],
  ["کتاب‌ها و منابع واژگان و مرور","کتاب‌ها و منابع آموزشی کره‌ای رو پیدا کن، معنی واژه‌ها رو توی دیکشنری ببین و لغت‌ها رو مرور کن.","책 · 단어","sky"],
  ["دستیار هوشمند سؤال‌هات رو بپرس","توی چت عمومی، به فارسی دربارهٔ زبان کره‌ای و زندگی در کره سؤال بپرس.","질문","lavender"],
  ["هاروکوریا کره فراتر از درس","توی هاروکوریا به موسیقی کره‌ای گوش بده و محتوای فرهنگی موجود رو ببین.","한국 문화","rose"],
] as const;
// Legacy English text from the same four historic seed rows. A translation edited independently
// is still preserved rather than guessing that it is stale.
const PRIOR_EN = [
  ["Specialized courses","The four language skills","Browse course outlines and see how the lessons cover listening, speaking, reading and writing."],
  ["Books and resources","Vocabulary and review","Find Korean learning materials, look up words in the dictionary and review your vocabulary."],
  ["AI assistant","Ask a question","Use general chat to ask in Persian about the Korean language and life in Korea."],
  ["HaruKorea","Korea beyond lessons","Listen to Korean music and explore the cultural content available in HaruKorea."],
] as const;
const normal = (s: string | null | undefined) => (s ?? "").normalize("NFC").replace(/[\u200c\u200d\u200f]/g,"").replace(/\s+/g," ").trim();
const equal = (a: string | null | undefined,b: string | null | undefined) => normal(a)===normal(b);

function identify(row: OnboardingSlideRow) {
  if (row.image_url || row.video_url) return { index:-1, legacy:false };
  const fullTitle = [row.title,row.title_accent].filter(Boolean).join(" ");
  const index = PRIOR_SEEDS.findIndex(([title,body,badge,color]) => row.color === color && equal(fullTitle,title) && equal(row.body,body) && equal(row.badge,badge));
  if (index >= 0) return { index, legacy:true };
  // Admin can seed the new approved defaults; retain their text while showing reference artwork.
  return { index:DEFAULT_SLIDES.findIndex(s=>row.color===s.color && equal(row.title,s.fa.title) && equal(row.title_accent,s.fa.accent) && equal(row.body,s.fa.body) && equal(row.badge,s.badge)), legacy:false };
}

export function resolveOnboardingRows(rows: OnboardingSlideRow[], locale: Locale): OnboardingSlide[] {
  if (!rows.length) return defaultSlides(locale);
  const defaults = defaultSlides(locale);
  const en = locale === "en";
  return rows.map(row=>{
    const {index,legacy}=identify(row);
    if (legacy && index>=0) {
      const prior = PRIOR_EN[index];
      const englishIsPrior = equal(row.title_en,prior[0]) && equal(row.title_accent_en,prior[1]) && equal(row.body_en,prior[2]);
      return {
        ...defaults[index], key:row.id,
        ...(en && row.title_en && !englishIsPrior ? {title:row.title_en,accent:row.title_accent_en || "",body:row.body_en || defaults[index].body} : {}),
      };
    }
    return {
      key:row.id,color:row.color,badge:row.badge ?? "",
      title:(en && row.title_en) || row.title, accent:(en && row.title_accent_en) || row.title_accent || "",
      body:(en && row.body_en) || row.body || "",image:row.image_url,video:row.video_url ?? null,
      ...(index>=0 ? {approvedArtwork:index} : {}),
    };
  });
}
