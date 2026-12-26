import type { Locale } from "@/lib/i18n/config";
import type { OnboardingSlide, SlideColor } from "./types";

type DefaultSlide = {
  color: SlideColor;
  badge: string;
  image: string | null;
  fa: { title: string; accent: string; body: string };
  en: { title: string; accent: string; body: string };
};

/**
 * Shown until Rose saves her own slides in /admin/onboarding (and the starting
 * point when she does). Kept out of the i18n dictionaries so the slides have one editor.
 */
export const DEFAULT_SLIDES: DefaultSlide[] = [
  {
    color: "peach",
    badge: "한국어 전문 강좌",
    image: null,
    fa: { title: "کره‌ای رو", accent: "اصولی یاد بگیر", body: "با دوره‌های تخصصی کوریافارسی، قدم‌به‌قدم از الفبا تا مهارت‌های زبان پیش برو." },
    en: { title: "Learn Korean", accent: "step by step", body: "Build your skills from Hangul onward with KoreaFarsi’s specialized courses." },
  },
  {
    color: "sky",
    badge: "교재 및 학습 자료",
    image: null,
    fa: { title: "هر روز،", accent: "یک قدم جلوتر", body: "با کتاب‌ها، دیکشنری و مرور واژگان، یادگیری رو به بخشی از روزت تبدیل کن." },
    en: { title: "Every day,", accent: "one step further", body: "Make learning part of your day with books, a dictionary and vocabulary review." },
  },
  {
    color: "lavender",
    badge: "한국어 전문 AI 튜터",
    image: null,
    fa: { title: "دستیار،", accent: "همراه یادگیری تو", body: "سؤال‌هات رو بپرس، مکالمه تمرین کن و برای بهتر نوشتن از دستیار کمک بگیر." },
    en: { title: "Assistant,", accent: "your learning companion", body: "Ask questions, practice conversation and get help improving your Korean writing." },
  },
  {
    color: "rose",
    badge: "하루코리아",
    image: null,
    fa: { title: "کره رو", accent: "بیشتر بشناس", body: "با موسیقی و فرهنگ کره‌ای، دنیای زبان کره‌ای رو فراتر از درس تجربه کن." },
    en: { title: "Discover Korea", accent: "beyond the lessons", body: "Explore Korean music and culture alongside your language learning." },
  },
];

export function defaultSlides(locale: Locale): OnboardingSlide[] {
  return DEFAULT_SLIDES.map((s, i) => ({ key: `default-${i}`, color: s.color, badge: s.badge, image: s.image, approvedArtwork: i, ...s[locale] }));
}
