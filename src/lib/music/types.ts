/** One lyric line: Korean, its Persian translation, and when it starts (seconds; null when the song has no timings). */
export type LyricLine = { t: number | null; ko: string; fa: string };

/** Mirrors public.music_tracks (supabase/migrations/0043_music.sql). */
export type MusicTrack = {
  id: string;
  title: string;
  title_fa: string | null;
  artist: string;
  genre: string | null;
  mood: string | null;
  cover_url: string | null;
  /** Optional looping cover video (migration 0044); the photo is its poster. */
  cover_video_url?: string | null;
  audio_path: string | null;
  duration_seconds: number | null;
  lyrics: LyricLine[];
  is_trending: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};

/** Mirrors public.music_playlists. */
export type MusicPlaylist = {
  id: string;
  title: string;
  title_en: string | null;
  cover_url: string | null;
  cover_video_url?: string | null;
  track_ids: string[];
  is_available: boolean;
  sort_order: number;
};

export const MUSIC_BROWSE = ["all", "artist", "genre", "mood"] as const;
export type MusicBrowse = (typeof MUSIC_BROWSE)[number];
