export type KoreaLifeCategory = "culture" | "travel" | "food" | "life" | "music" | "podcast" | "story";

/** Display order of the HaruKorea sections. */
export const KOREA_LIFE_CATEGORIES: KoreaLifeCategory[] = ["culture", "travel", "food", "life", "music", "podcast", "story"];

/** Mirrors public.korea_life_posts (supabase/migrations/0018_korea_life.sql). */
export type KoreaLifePost = {
  id: string;
  slug: string;
  category: KoreaLifeCategory;
  title: string;
  title_en: string | null;
  excerpt: string | null;
  excerpt_en: string | null;
  body: string | null;
  body_en: string | null;
  cover_image_url: string | null;
  /** Optional cover video (public URL), played muted on a loop with the image as its poster. Undefined until migration 0036 has run. */
  cover_video_url?: string | null;
  is_available: boolean;
  /** Shown to admins only (while Available is off). */
  is_preview: boolean;
  sort_order: number;
};
