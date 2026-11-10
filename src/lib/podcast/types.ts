import type { LyricLine } from "@/lib/music/types";

export const PODCAST_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type PodcastLevel = (typeof PODCAST_LEVELS)[number];

/** One episode as the learner's browser gets it (no audio path; transcript only when they may hear it). */
export type PodcastEpisode = {
  id: string;
  title: string;
  title_en: string | null;
  host: string;
  host_image_url: string | null;
  description: string | null;
  description_en: string | null;
  category: string | null;
  level: PodcastLevel | null;
  cover_url: string | null;
  cover_video_url: string | null;
  duration_seconds: number | null;
  transcript: LyricLine[];
  is_premium: boolean;
  is_featured: boolean;
  is_available: boolean;
  /** Premium and not yet bought by this learner. */
  locked: boolean;
  /** Shop product for premium episodes: slug + price for the Buy button. */
  product: { slug: string; price: number; compare_at: number | null; available: boolean } | null;
  likes: number;
  saves: number;
};

/** Mirrors public.podcast_playlists (supabase/migrations/0045_podcasts.sql). */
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

/** Full admin row. */
export type PodcastEpisodeRow = Omit<PodcastEpisode, "locked" | "product" | "likes" | "saves"> & {
  audio_path: string | null;
  product_id: string | null;
  is_preview: boolean;
  sort_order: number;
};
