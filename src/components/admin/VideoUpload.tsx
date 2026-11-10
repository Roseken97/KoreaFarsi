/** Shared cover-video constants (the picker itself is CoverUpload in ./MediaUpload). */
export { MAX_COVER_VIDEO_MB } from "./MediaUpload";

/** Shown when a video was set but its column doesn't exist yet. */
export const VIDEO_MIGRATION_TEXT = "Videos need a one-time database update: run supabase/migrations/0036_cover_videos.sql in Supabase → SQL Editor, then save again.";
