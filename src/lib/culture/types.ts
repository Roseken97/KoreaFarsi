import type { LyricLine } from "@/lib/music/types";
import type { Chapter } from "@/lib/podcast/types";

export const CULTURE_CATEGORIES = ["history", "heritage", "traditions", "arts", "cuisine", "modern"] as const;
export type CultureCategory = (typeof CULTURE_CATEGORIES)[number];

export type CultureChannel = { id: string; name: string; name_en: string | null; avatar_url: string | null; is_verified: boolean; subscribers: number };

/** A video as the learner's browser gets it (no storage path). */
export type CultureVideo = {
  id: string;
  channel_id: string | null;
  category: CultureCategory;
  title: string;
  title_en: string | null;
  description: string | null;
  description_en: string | null;
  tags: string[];
  thumbnail_url: string | null;
  duration_seconds: number | null;
  transcript: LyricLine[];
  chapters: Chapter[];
  views: number;
  likes: number;
  saves: number;
  comments: number;
  is_new: boolean;
  is_featured: boolean;
};

export type CulturePlaylist = { id: string; title: string; title_en: string | null; subtitle: string | null; subtitle_en: string | null; cover_url: string | null; video_ids: string[]; is_guide: boolean };
export type CultureUserList = { id: string; title: string; video_ids: string[] };
export type CultureComment = { id: string; body: string; created_at: string; author: string; mine: boolean };

export type CultureData = {
  channels: CultureChannel[];
  videos: CultureVideo[];
  playlists: CulturePlaylist[];
  lists: CultureUserList[];
  liked: string[];
  saved: string[];
  subscribed: string[];
  signedIn: boolean;
  isAdmin: boolean;
};

/** Admin rows. */
export type CultureVideoRow = Omit<CultureVideo, "likes" | "saves" | "comments"> & { video_path: string | null; is_available: boolean; is_preview: boolean; sort_order: number };
export type CultureChannelRow = Omit<CultureChannel, "subscribers"> & { sort_order: number };
export type CulturePlaylistRow = CulturePlaylist & { is_available: boolean; sort_order: number };
