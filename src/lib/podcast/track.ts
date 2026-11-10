import type { MusicTrack } from "@/lib/music/types";
import type { PodcastEpisode } from "./types";

/** An episode in the shared player's track shape (host as artist, transcript as lyrics). */
export function episodeTrack(e: PodcastEpisode): MusicTrack {
  return {
    id: e.id,
    title: e.title,
    title_fa: null,
    artist: e.host,
    genre: e.category,
    mood: null,
    cover_url: e.cover_url,
    cover_video_url: e.cover_video_url,
    audio_path: null,
    duration_seconds: e.duration_seconds,
    lyrics: e.transcript,
    is_trending: e.is_featured,
    is_available: e.is_available,
    is_preview: false,
    sort_order: 0,
  };
}
