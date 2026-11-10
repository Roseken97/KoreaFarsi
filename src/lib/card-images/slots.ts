/**
 * Photos on the section cards (Home, Korea Life) and the sign-in screens. Edited at /admin/card-images.
 * Stored as rows in `site_copy` under `cardImage.<slot>` (locale "fa"), and an optional looping video under
 * `cardVideo.<slot>` (the photo is its poster), so they ride
 * the same cache and need no table of their own; those keys aren't message paths,
 * so the copy editor and applyOverrides ignore them.
 */
export const CARD_IMAGE_SLOTS = [
  { slot: "home.courses", group: "Home", label: "My courses" },
  { slot: "home.bookstore", group: "Home", label: "Bookstore" },
  { slot: "home.aiHub", group: "Home", label: "AI assistant" },
  { slot: "home.koreaLife", group: "Home", label: "HaruKorea" },
  { slot: "koreaLife.culture", group: "HaruKorea", label: "Culture" },
  { slot: "koreaLife.travel", group: "HaruKorea", label: "Travel" },
  { slot: "koreaLife.food", group: "HaruKorea", label: "Food" },
  { slot: "koreaLife.life", group: "HaruKorea", label: "Everyday life" },
  { slot: "koreaLife.music", group: "HaruKorea", label: "Music" },
  { slot: "koreaLife.podcast", group: "HaruKorea", label: "Podcast" },
  { slot: "koreaLife.story", group: "HaruKorea", label: "Korea Story" },
  { slot: "food.mukbang", group: "HaruKorea Food", label: "Mukbang" },
  { slot: "food.recipes", group: "HaruKorea Food", label: "Recipes" },
  { slot: "food.desserts", group: "HaruKorea Food", label: "Desserts" },
  { slot: "food.reviews", group: "HaruKorea Food", label: "Food reviews" },
  { slot: "culture.history", group: "HaruKorea Culture", label: "History" },
  { slot: "culture.heritage", group: "HaruKorea Culture", label: "Heritage" },
  { slot: "culture.traditions", group: "HaruKorea Culture", label: "Traditions" },
  { slot: "culture.arts", group: "HaruKorea Culture", label: "Arts & Media" },
  { slot: "culture.cuisine", group: "HaruKorea Culture", label: "Cuisine" },
  { slot: "culture.modern", group: "HaruKorea Culture", label: "Modern Life" },
  { slot: "life.daily", group: "HaruKorea Life", label: "Daily life" },
  { slot: "life.work", group: "HaruKorea Life", label: "Work & jobs" },
  { slot: "life.study", group: "HaruKorea Life", label: "Universities & study" },
  { slot: "life.health", group: "HaruKorea Life", label: "Health" },
  { slot: "life.money", group: "HaruKorea Life", label: "Costs & money" },
  { slot: "life.etiquette", group: "HaruKorea Life", label: "Etiquette" },
  { slot: "life.facts", group: "HaruKorea Life", label: "Fun facts" },
  { slot: "life.tech", group: "HaruKorea Life", label: "Technology" },
  { slot: "life.transport", group: "HaruKorea Life", label: "Transport" },
  { slot: "auth.login", group: "Sign-in screens", label: "Log in (top panel)" },
  { slot: "auth.signup", group: "Sign-in screens", label: "Sign up (hexagon)", noVideo: true },
] as const;

export type CardImageSlot = (typeof CARD_IMAGE_SLOTS)[number]["slot"];
export type CardImages = Partial<Record<CardImageSlot, string>>;

export type CardVideos = Partial<Record<CardImageSlot, string>>;

export const CARD_IMAGE_PREFIX = "cardImage.";
export const CARD_VIDEO_PREFIX = "cardVideo.";
export const CARD_IMAGE_LOCALE = "fa";

export function isCardImageSlot(slot: string): slot is CardImageSlot {
  return CARD_IMAGE_SLOTS.some((s) => s.slot === slot);
}

/** The hexagon is drawn as an SVG mask, which can't hold a video. */
export function slotTakesVideo(slot: CardImageSlot) {
  return !CARD_IMAGE_SLOTS.some((s) => s.slot === slot && "noVideo" in s);
}

export function pickCardImages(overrides: Record<string, string>, prefix = CARD_IMAGE_PREFIX): CardImages {
  const out: CardImages = {};
  for (const { slot } of CARD_IMAGE_SLOTS) {
    const url = overrides[prefix + slot];
    if (url) out[slot] = url;
  }
  return out;
}
