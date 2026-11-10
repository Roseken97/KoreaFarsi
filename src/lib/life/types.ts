import type { LyricLine } from "@/lib/music/types";
import type { Chapter } from "@/lib/podcast/types";

export const LIFE_CATEGORIES = ["daily", "work", "study", "health", "money", "etiquette", "facts", "tech", "transport"] as const;
export type LifeCategory = (typeof LIFE_CATEGORIES)[number];

export type LifeLink = { title: string; url: string };

/** A written article ("Articles & info"). */
export type LifeArticle = {
  id: string;
  category: LifeCategory;
  title: string;
  title_en: string | null;
  summary: string | null;
  summary_en: string | null;
  body: string | null;
  body_en: string | null;
  cover_url: string | null;
  minutes: number | null;
  views: number;
  saves: number;
  is_featured: boolean;
  created_at: string;
};

export type LifeChannel = { id: string; name: string; name_en: string | null; avatar_url: string | null; is_verified: boolean; subscribers: number };

/** A video as the learner's browser gets it (no storage path). */
export type LifeVideo = {
  id: string;
  channel_id: string | null;
  category: LifeCategory;
  title: string;
  title_en: string | null;
  description: string | null;
  description_en: string | null;
  tags: string[];
  thumbnail_url: string | null;
  duration_seconds: number | null;
  transcript: LyricLine[];
  chapters: Chapter[];
  links: LifeLink[];
  views: number;
  likes: number;
  saves: number;
  comments: number;
  is_new: boolean;
  is_featured: boolean;
  created_at: string;
};

export type LifePlaylist = { id: string; title: string; title_en: string | null; subtitle: string | null; subtitle_en: string | null; cover_url: string | null; video_ids: string[]; is_guide: boolean };
export type LifeUserList = { id: string; title: string; video_ids: string[] };
export type LifeComment = { id: string; body: string; created_at: string; author: string; mine: boolean };

export type LifeData = {
  channels: LifeChannel[];
  videos: LifeVideo[];
  articles: LifeArticle[];
  savedArticles: string[];
  playlists: LifePlaylist[];
  lists: LifeUserList[];
  liked: string[];
  saved: string[];
  subscribed: string[];
  signedIn: boolean;
  isAdmin: boolean;
};

/** Admin rows. */
export type LifeVideoRow = Omit<LifeVideo, "likes" | "saves" | "comments"> & { video_path: string | null; is_available: boolean; is_preview: boolean; sort_order: number };
export type LifeChannelRow = Omit<LifeChannel, "subscribers"> & { sort_order: number };
export type LifeArticleRow = Omit<LifeArticle, "saves"> & { is_available: boolean; is_preview: boolean; sort_order: number };
export type LifePlaylistRow = LifePlaylist & { is_available: boolean; sort_order: number };
