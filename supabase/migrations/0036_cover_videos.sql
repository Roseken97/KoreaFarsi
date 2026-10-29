-- Covers can carry a video as well as (or instead of) an image, like announcements (0034): a public URL in the
-- "covers" bucket, played muted on a loop with the image as its poster. Card videos need no column: they are
-- site_copy rows under "cardVideo.<slot>". Run once in Supabase → SQL Editor. Safe to re-run.

alter table public.courses add column if not exists cover_video_url text;
alter table public.products add column if not exists cover_video_url text;
alter table public.korea_life_posts add column if not exists cover_video_url text;
alter table public.onboarding_slides add column if not exists video_url text;
