import type { LyricLine } from "@/lib/music/types";

export const PODCAST_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type PodcastLevel = (typeof PODCAST_LEVELS)[number];

export const SHOW_CATEGORIES = ["education", "language", "lifestyle", "culture", "business"] as const;
export type ShowCategory = (typeof SHOW_CATEGORIES)[number];

export type MediaType = "audio" | "video";

/** A chapter mark inside an episode. */
export type Chapter = { t: number; title: string };

/** Shop product that unlocks a premium show or episode: slug + price for the Buy button. */
export type ProductOffer = { slug: string; price: number; compare_at: number | null; available: boolean };

/** One podcast (channel) as the learner's browser gets it. */
export type PodcastShow = {
  id: string;
  title: string;
  title_en: string | null;
  host: string;
  host_image_url: string | null;
  description: string | null;
  description_en: string | null;
  category: ShowCategory | null;
  cover_url: string | null;
  cover_video_url: string | null;
  banner_url: string | null;
  tags: string[];
  is_premium: boolean;
  is_verified: boolean;
  is_featured: boolean;
  /** Premium and not bought by this learner. */
  locked: boolean;
  product: ProductOffer | null;
};

/** One episode as the learner's browser gets it (no media path; transcript only when they may play it). */
export type PodcastEpisode = {
  id: string;
  show_id: string | null;
  number: number | null;
  title: string;
  title_en: string | null;
  host: string;
  host_image_url: string | null;
  description: string | null;
  description_en: string | null;
  category: string | null;
  level: PodcastLevel | null;
  media_type: MediaType;
  cover_url: string | null;
  cover_video_url: string | null;
  duration_seconds: number | null;
  transcript: LyricLine[];
  chapters: Chapter[];
  tags: string[];
  is_premium: boolean;
  is_free: boolean;
  is_featured: boolean;
  is_available: boolean;
  /** Needs a purchase (its own premium product, or its show's) that this learner hasn't made. */
  locked: boolean;
  /** What to buy to unlock it (the episode's product, else its show's). */
  product: ProductOffer | null;
  likes: number;
  saves: number;
};

/** Mirrors public.podcast_playlists (curated by admins). */
export type PodcastPlaylist = {
  id: string;
  title: string;
  title_en: string | null;
  cover_url: string | null;
  cover_video_url: string | null;
  episode_ids: string[];
  is_available: boolean;
  sort_order: number;
};

/** A learner's own playlist. */
export type UserPodcastPlaylist = { id: string; title: string; episode_ids: string[] };

export type PodcastComment = { id: string; body: string; created_at: string; author: string; mine: boolean };

/** Full admin rows. */
export type PodcastEpisodeRow = Omit<PodcastEpisode, "locked" | "product" | "likes" | "saves"> & {
  audio_path: string | null;
  product_id: string | null;
  is_preview: boolean;
  sort_order: number;
};
export type PodcastShowRow = Omit<PodcastShow, "locked" | "product"> & {
  product_id: string | null;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};
