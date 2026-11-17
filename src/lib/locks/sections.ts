/** The parts of the app the admin can lock. Shared by the server guard and the admin page. */
export type LockKey =
  | "courses" | "library" | "dictionary" | "planner" | "vocab" | "korea-life" | "shop"
  | "ai-hub" | "ai-chat" | "ai-speak" | "ai-listen" | "ai-shadow" | "ai-grammar";

export const LOCK_SECTIONS: { key: LockKey; fa: string; en: string; path: string; parent?: LockKey }[] = [
  { key: "courses", fa: "دوره‌ها", en: "Courses", path: "/courses" },
  { key: "library", fa: "کتابخانه", en: "Library", path: "/library" },
  { key: "dictionary", fa: "دیکشنری", en: "Dictionary", path: "/dictionary" },
  { key: "planner", fa: "برنامه‌ریز", en: "Planner", path: "/planner" },
  { key: "vocab", fa: "مرور واژگان", en: "Vocabulary review", path: "/vocab" },
  { key: "korea-life", fa: "HaruKorea (زندگی در کره)", en: "HaruKorea", path: "/korea-life" },
  { key: "shop", fa: "فروشگاه", en: "Shop", path: "/shop" },
  { key: "ai-hub", fa: "AI Hub (کل بخش هوش مصنوعی)", en: "AI Hub (whole section)", path: "/ai-hub" },
  { key: "ai-chat", fa: "چت هوشمند", en: "Smart chat", path: "/ai-hub/chat", parent: "ai-hub" },
  { key: "ai-speak", fa: "مکالمه", en: "Conversation", path: "/ai-hub/speak", parent: "ai-hub" },
  { key: "ai-listen", fa: "شنیداری", en: "Listening", path: "/ai-hub/listen", parent: "ai-hub" },
  { key: "ai-shadow", fa: "شدوینگ", en: "Shadowing", path: "/ai-hub/shadow", parent: "ai-hub" },
  { key: "ai-grammar", fa: "گرامر", en: "Grammar", path: "/ai-hub/grammar", parent: "ai-hub" },
];
