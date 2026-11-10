-- Music covers can be a looping video too (the photo becomes its poster), like every other cover in the app.
alter table public.music_tracks add column if not exists cover_video_url text;
alter table public.music_playlists add column if not exists cover_video_url text;
