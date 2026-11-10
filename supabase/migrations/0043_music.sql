-- HaruKorea Music: songs with timed Korean lyrics (+ Persian translation), curated playlists, each learner's favourites.
-- Audio files live in the private "courses" bucket under music/ and are streamed through short-lived signed URLs.

create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_fa text,
  artist text not null default '',
  genre text,
  mood text,
  cover_url text,
  audio_path text,
  duration_seconds numeric,
  -- [{ "t": seconds | null, "ko": "가사", "fa": "ترجمه" }]
  lyrics jsonb not null default '[]'::jsonb,
  is_trending boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.music_tracks enable row level security;
drop policy if exists "music_tracks: public read" on public.music_tracks;
create policy "music_tracks: public read" on public.music_tracks for select using (is_available = true);
create index if not exists music_tracks_sort_idx on public.music_tracks (sort_order, created_at desc);

create table if not exists public.music_playlists (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text,
  cover_url text,
  track_ids uuid[] not null default '{}',
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.music_playlists enable row level security;
drop policy if exists "music_playlists: public read" on public.music_playlists;
create policy "music_playlists: public read" on public.music_playlists for select using (is_available = true);

create table if not exists public.music_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id uuid not null references public.music_tracks (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);
alter table public.music_favorites enable row level security;
drop policy if exists "music_favorites: own read" on public.music_favorites;
create policy "music_favorites: own read" on public.music_favorites for select using (user_id = auth.uid());
drop policy if exists "music_favorites: own insert" on public.music_favorites;
create policy "music_favorites: own insert" on public.music_favorites for insert with check (user_id = auth.uid());
drop policy if exists "music_favorites: own delete" on public.music_favorites;
create policy "music_favorites: own delete" on public.music_favorites for delete using (user_id = auth.uid());

-- Banners on the music home.
alter table public.announcements drop constraint if exists announcements_placement_check;
alter table public.announcements add constraint announcements_placement_check check (placement in ('all', 'home', 'courses', 'music'));
