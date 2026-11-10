import type { LyricLine } from "@/lib/music/types";

export const FOOD_CATEGORIES = ["mukbang", "recipes", "desserts", "reviews"] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export type FoodChannel = { id: string; name: string; name_en: string | null; avatar_url: string | null; description: string | null; is_verified: boolean; subscribers: number };
export type FoodTopic = { id: string; title: string; title_en: string | null; image_url: string | null };

/** A video as the learner's browser gets it (no storage path). */
export type FoodVideo = {
  id: string;
  channel_id: string | null;
  topic_id: string | null;
  category: FoodCategory;
  title: string;
  title_en: string | null;
  description: string | null;
  description_en: string | null;
  tags: string[];
  thumbnail_url: string | null;
  duration_seconds: number | null;
  transcript: LyricLine[];
  views: number;
  likes: number;
  saves: number;
  is_new: boolean;
  is_featured: boolean;
  created_at: string;
};

export type FoodPlaylist = { id: string; title: string; title_en: string | null; cover_url: string | null; video_ids: string[] };

export type FoodData = {
  channels: FoodChannel[];
  topics: FoodTopic[];
  videos: FoodVideo[];
  playlists: FoodPlaylist[];
  /** video id → 1 (like) / -1 (dislike) for this learner */
  reactions: Record<string, 1 | -1>;
  saved: string[];
  subscribed: string[];
  signedIn: boolean;
};

/** Admin rows. */
export type FoodVideoRow = Omit<FoodVideo, "likes" | "saves"> & { video_path: string | null; is_available: boolean; is_preview: boolean; sort_order: number };
export type FoodChannelRow = Omit<FoodChannel, "subscribers"> & { sort_order: number };
export type FoodTopicRow = FoodTopic & { sort_order: number };
export type FoodPlaylistRow = FoodPlaylist & { is_available: boolean; sort_order: number };
