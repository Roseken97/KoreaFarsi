-- HaruKorea Podcast, second layout: shows (a podcast with a host, banner and many episodes), audio or video episodes
-- with chapters and tags, follows, comments, and each learner's own playlists. A premium show is one shop product
-- that unlocks all its episodes (episodes marked free stay open); single premium episodes still work as before.

create table if not exists public.podcast_shows (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text,
  host text not null default '',
  host_image_url text,
  description text,
  description_en text,
  category text check (category in ('education', 'language', 'lifestyle', 'culture', 'business')),
  cover_url text,
  cover_video_url text,
  banner_url text,
  tags text[] not null default '{}',
  is_premium boolean not null default false,
  product_id uuid references public.products (id) on delete set null,
  is_verified boolean not null default false,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.podcast_shows enable row level security;
drop policy if exists "podcast_shows: public read" on public.podcast_shows;
create policy "podcast_shows: public read" on public.podcast_shows for select using (is_available = true);

alter table public.podcast_episodes add column if not exists show_id uuid references public.podcast_shows (id) on delete set null;
alter table public.podcast_episodes add column if not exists number int;
alter table public.podcast_episodes add column if not exists media_type text not null default 'audio' check (media_type in ('audio', 'video'));
alter table public.podcast_episodes add column if not exists chapters jsonb not null default '[]'::jsonb;
alter table public.podcast_episodes add column if not exists tags text[] not null default '{}';
alter table public.podcast_episodes add column if not exists is_free boolean not null default false;
grant select (show_id, number, media_type, chapters, tags, is_free) on public.podcast_episodes to anon, authenticated;

create table if not exists public.podcast_follows (
  user_id uuid not null references auth.users (id) on delete cascade,
  show_id uuid not null references public.podcast_shows (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, show_id)
);
alter table public.podcast_follows enable row level security;
drop policy if exists "podcast_follows: own" on public.podcast_follows;
create policy "podcast_follows: own" on public.podcast_follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.podcast_comments (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null references public.podcast_episodes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists podcast_comments_episode_idx on public.podcast_comments (episode_id, created_at desc);
alter table public.podcast_comments enable row level security;
drop policy if exists "podcast_comments: read" on public.podcast_comments;
create policy "podcast_comments: read" on public.podcast_comments for select using (true);
drop policy if exists "podcast_comments: own insert" on public.podcast_comments;
create policy "podcast_comments: own insert" on public.podcast_comments for insert with check (user_id = auth.uid());
drop policy if exists "podcast_comments: own delete" on public.podcast_comments;
create policy "podcast_comments: own delete" on public.podcast_comments for delete using (user_id = auth.uid());

create table if not exists public.podcast_user_playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  episode_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.podcast_user_playlists enable row level security;
drop policy if exists "podcast_user_playlists: own" on public.podcast_user_playlists;
create policy "podcast_user_playlists: own" on public.podcast_user_playlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Banners on the podcast home.
alter table public.announcements drop constraint if exists announcements_placement_check;
alter table public.announcements add constraint announcements_placement_check check (placement in ('all', 'home', 'courses', 'music', 'podcast'));
