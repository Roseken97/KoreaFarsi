-- Announcements can carry a video as well as (or instead of) an image: a public URL in the "covers" bucket.
-- The banner plays it muted and looped; the image, if any, is its poster. Run once in Supabase → SQL Editor. Safe to re-run.

alter table public.announcements add column if not exists video_url text;
