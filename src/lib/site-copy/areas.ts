import type { Locale } from "@/lib/i18n/config";
import { copyEntries, type CopyEntry } from "./entries";

/** A heading on the App Admin page that holds several areas. */
export type CopyGroup = { id: string; label: Record<Locale, string> };
export const COPY_GROUPS: CopyGroup[] = [
  { id: "website", label: { en: "Website & install", fa: "وب‌سایت و نصب" } },
  { id: "start", label: { en: "Getting started", fa: "شروع کار" } },
  { id: "app", label: { en: "Main app", fa: "بخش‌های اصلی اپ" } },
  { id: "learning", label: { en: "Learning", fa: "آموزش" } },
  { id: "harukorea", label: { en: "HaruKorea", fa: "HaruKorea" } },
  { id: "ai", label: { en: "AI Hub", fa: "هوش مصنوعی" } },
  { id: "system", label: { en: "Support, errors & admin", fa: "پشتیبانی، خطاها و ادمین" } },
];

/** One part of the app in the App Admin editor, made of one or more top-level message sections. */
export type CopyArea = { id: string; group: string; label: Record<Locale, string>; sections: string[] };

/** Ordered as a learner meets the app. Message sections not listed here land in "general". */
export const COPY_AREAS: CopyArea[] = [
  { id: "landing", group: "website", label: { en: "Website pages", fa: "صفحه‌های وب‌سایت" }, sections: ["homepage", "marketing", "site", "terms"] },
  { id: "shop", group: "website", label: { en: "Website shop", fa: "فروشگاه وب‌سایت" }, sections: ["shop"] },
  { id: "install", group: "website", label: { en: "Install & splash", fa: "نصب اپ و صفحه‌ی آغاز" }, sections: ["splash", "installScreen", "installGate"] },

  { id: "auth", group: "start", label: { en: "Sign in & sign up", fa: "ورود و ثبت‌نام" }, sections: ["auth", "welcome"] },
  { id: "onboarding", group: "start", label: { en: "Onboarding slides", fa: "اسلایدهای شروع" }, sections: ["onboarding"] },

  { id: "home", group: "app", label: { en: "Home & menu", fa: "خانه و منو" }, sections: ["home", "nav"] },
  { id: "notifications", group: "app", label: { en: "Notifications", fa: "اعلان‌ها" }, sections: ["notifications"] },
  { id: "account", group: "app", label: { en: "Account & settings", fa: "حساب کاربری و تنظیمات" }, sections: ["account", "language", "devices", "appUpdates"] },
  { id: "guide", group: "app", label: { en: "App guide", fa: "راهنمای اپ" }, sections: ["guide"] },

  { id: "courses", group: "learning", label: { en: "Courses", fa: "دوره‌ها" }, sections: ["courses"] },
  { id: "practice", group: "learning", label: { en: "Exercises", fa: "تمرین‌ها" }, sections: ["practice"] },
  { id: "library", group: "learning", label: { en: "Library", fa: "کتابخانه" }, sections: ["library"] },
  { id: "bookstore", group: "learning", label: { en: "Bookstore & orders", fa: "کتاب‌فروشی و سفارش‌ها" }, sections: ["bookstore", "orders"] },
  { id: "planner", group: "learning", label: { en: "Planner", fa: "برنامه‌ریز" }, sections: ["planner"] },
  { id: "dictionary", group: "learning", label: { en: "Dictionary", fa: "دیکشنری" }, sections: ["dictionaryPage"] },

  { id: "korea-life", group: "harukorea", label: { en: "HaruKorea home & shelves", fa: "صفحه‌ی اصلی و قفسه‌ها" }, sections: ["koreaLife", "shelves"] },
  { id: "music", group: "harukorea", label: { en: "Music", fa: "موزیک" }, sections: ["music"] },
  { id: "podcast", group: "harukorea", label: { en: "Podcast", fa: "پادکست" }, sections: ["podcast"] },
  { id: "food", group: "harukorea", label: { en: "Food", fa: "غذا" }, sections: ["food"] },
  { id: "travel", group: "harukorea", label: { en: "Travel", fa: "سفر" }, sections: ["travel"] },
  { id: "culture", group: "harukorea", label: { en: "Culture", fa: "فرهنگ" }, sections: ["culture"] },
  { id: "life", group: "harukorea", label: { en: "Life", fa: "زندگی" }, sections: ["life"] },
  { id: "story", group: "harukorea", label: { en: "Korea Story", fa: "کوریا استوری" }, sections: ["story"] },

  { id: "ai", group: "ai", label: { en: "AI practice", fa: "تمرین با هوش مصنوعی" }, sections: ["aiPractice"] },
  { id: "chat", group: "ai", label: { en: "AI chat", fa: "چت هوش مصنوعی" }, sections: ["chat"] },

  { id: "support", group: "system", label: { en: "Help & tickets", fa: "پشتیبانی و تیکت‌ها" }, sections: ["systemTickets"] },
  { id: "general", group: "system", label: { en: "General & errors", fa: "عمومی و پیام‌های خطا" }, sections: ["common", "errors", "placeholders", "notFound"] },
  { id: "admin", group: "system", label: { en: "Admin pages", fa: "صفحه‌های ادمین" }, sections: ["admin", "productsAdmin", "coursesAdmin", "usersAdmin"] },
];

const GENERAL = "general";

export function areaOf(section: string) {
  return COPY_AREAS.find((a) => a.sections.includes(section))?.id ?? GENERAL;
}

export function getCopyArea(id: string) {
  return COPY_AREAS.find((a) => a.id === id) ?? null;
}

export function entriesForArea(id: string): CopyEntry[] {
  return copyEntries().filter((e) => areaOf(e.section) === id);
}
