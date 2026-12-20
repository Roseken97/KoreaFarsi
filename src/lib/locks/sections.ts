/** The parts of the app the admin can lock. Shared by the server guard and the admin page. */
export type LockKey =
  | "courses" | "library" | "dictionary" | "planner" | "vocab" | "korea-life" | "shop"
  | "hk-music" | "hk-podcast" | "hk-food" | "hk-travel" | "hk-culture" | "hk-life" | "hk-story"
  | "ai-hub" | "ai-chat" | "ai-speak" | "ai-listen" | "ai-shadow" | "ai-grammar" | "ai-writing";

export const LOCK_SECTIONS: { key: LockKey; fa: string; en: string; path: string; parent?: LockKey }[] = [
  { key: "courses", fa: "دوره‌ها", en: "Courses", path: "/courses" },
  { key: "library", fa: "کتابخانه", en: "Library", path: "/library" },
  { key: "dictionary", fa: "دیکشنری", en: "Dictionary", path: "/dictionary" },
  { key: "planner", fa: "برنامه‌ریز", en: "Planner", path: "/planner" },
  { key: "vocab", fa: "مرور واژگان", en: "Vocabulary review", path: "/vocab" },
  { key: "korea-life", fa: "HaruKorea (کل بخش)", en: "HaruKorea (whole section)", path: "/korea-life" },
  { key: "hk-music", fa: "موزیک", en: "Music", path: "/korea-life/music", parent: "korea-life" },
  { key: "hk-podcast", fa: "پادکست", en: "Podcasts", path: "/korea-life/podcast", parent: "korea-life" },
  { key: "hk-food", fa: "غذا", en: "Food", path: "/korea-life/food", parent: "korea-life" },
  { key: "hk-travel", fa: "سفر", en: "Travel", path: "/korea-life/travel", parent: "korea-life" },
  { key: "hk-culture", fa: "فرهنگ", en: "Culture", path: "/korea-life/culture", parent: "korea-life" },
  { key: "hk-life", fa: "زندگی", en: "Life", path: "/korea-life/life", parent: "korea-life" },
  { key: "hk-story", fa: "کوریا استوری", en: "Korea Story", path: "/korea-life/story", parent: "korea-life" },
  { key: "shop", fa: "فروشگاه", en: "Shop", path: "/shop" },
  { key: "ai-hub", fa: "AI Hub (کل بخش هوش مصنوعی)", en: "AI Hub (whole section)", path: "/ai-hub" },
  { key: "ai-chat", fa: "چت هوشمند", en: "Smart chat", path: "/ai-hub/chat", parent: "ai-hub" },
  { key: "ai-speak", fa: "مکالمه", en: "Conversation", path: "/ai-hub/speak", parent: "ai-hub" },
  { key: "ai-listen", fa: "شنیداری", en: "Listening", path: "/ai-hub/listen", parent: "ai-hub" },
  { key: "ai-shadow", fa: "شدوینگ", en: "Shadowing", path: "/ai-hub/shadow", parent: "ai-hub" },
  { key: "ai-grammar", fa: "گرامر", en: "Grammar", path: "/ai-hub/grammar", parent: "ai-hub" },
  { key: "ai-writing", fa: "اصلاح رایتینگ", en: "Writing correction", path: "/ai-hub/writing", parent: "ai-hub" },
];
