import type { LyricLine } from "@/lib/music/types";

export const STORY_CATEGORIES = ["novel", "short", "classic", "kids"] as const;
export type StoryCategory = (typeof STORY_CATEGORIES)[number];

/** A 16:9 frame that is on screen from `t` (seconds into the narration) until the next frame's `t`. */
export type StoryPage = { t: number; image: string | null };

export type StoryChapter = {
  id: string;
  book_id: string;
  number: number;
  title: string | null;
  title_fa: string | null;
  duration_seconds: number | null;
  transcript: LyricLine[];
  pages: StoryPage[];
  has_audio: boolean;
};

/** An episode in a chapter's list (its pages are fetched when it is opened). */
export type StoryEpisode = { id: string; chapter_id: string; number: number; title: string | null; title_fa: string | null; page_count: number };
/** One short page of an episode: a few lines, an optional picture and its own voice (signed URL). */
export type StoryEpisodePage = { id: string; position: number; text_ko: string | null; text_fa: string | null; image_url: string | null; audio_url: string | null; duration_seconds: number | null };

export type StoryBook = {
  id: string;
  title: string;
  title_fa: string | null;
  title_en: string | null;
  author: string | null;
  author_fa: string | null;
  narrator: string | null;
  category: StoryCategory;
  description: string | null;
  description_en: string | null;
  cover_url: string | null;
  is_featured: boolean;
  is_new: boolean;
  created_at: string;
};

export type StoryProgress = { book_id: string; chapter_id: string; position: number; updated_at: string; episode_id?: string | null; page_index?: number | null };
export type StoryMark = { id: string; chapter_id: string; page: number; note: string | null; created_at: string };

export type StoryData = {
  books: StoryBook[];
  chapters: StoryChapter[];
  episodes: StoryEpisode[];
  favorites: string[];
  progress: StoryProgress[];
  marks: StoryMark[];
  signedIn: boolean;
};

/** Admin rows. */
export type StoryEpisodeRow = StoryEpisode & { is_available: boolean };
export type StoryPageRow = { id: string; episode_id: string; position: number; text_ko: string | null; text_fa: string | null; image_url: string | null; audio_path: string | null; duration_seconds: number | null };
export type StoryBookRow = StoryBook & { is_available: boolean; is_preview: boolean; sort_order: number };
export type StoryChapterRow = Omit<StoryChapter, "has_audio"> & { audio_path: string | null; is_available: boolean };

/** Index of the frame showing at `time` (0 when there are none yet). */
export function pageAt(pages: StoryPage[], time: number): number {
  let at = 0;
  for (let i = 0; i < pages.length; i++) if (pages[i].t <= time + 0.05) at = i;
  return at;
}
