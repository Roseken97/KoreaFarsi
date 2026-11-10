-- HaruKorea Podcast: episodes (free or premium), curated playlists, each learner's likes and saves.
-- Premium episodes are sold as shop products (category 'podcast'): buying one grants it in user_library, like courses.
-- Audio lives in the private "courses" bucket under podcasts/; the transcript and audio path are not readable by
-- learners directly (column grants below) — the server hands them out only to people who may hear the episode.

alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check check (category in ('course', 'book', 'planner', 'bundle', 'merch', 'podcast'));

create table if not exists public.podcast_episodes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text,
  host text not null default '',
  host_image_url text,
  description text,
  description_en text,
  category text,
  level text check (level in ('beginner', 'intermediate', 'advanced')),
  cover_url text,
  cover_video_url text,
  audio_path text,
  duration_seconds numeric,
  -- [{ "t": seconds | null, "ko": "...", "fa": "..." }]
  transcript jsonb not null default '[]'::jsonb,
  is_premium boolean not null default false,
  product_id uuid references public.products (id) on delete set null,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.podcast_episodes enable row level security;
drop policy if exists "podcast_episodes: public read" on public.podcast_episodes;
create policy "podcast_episodes: public read" on public.podcast_episodes for select using (is_available = true);
revoke select on public.podcast_episodes from anon, authenticated;
grant select (id, title, title_en, host, host_image_url, description, description_en, category, level, cover_url, cover_video_url,
  duration_seconds, is_premium, product_id, is_featured, is_available, is_preview, sort_order, created_at)
  on public.podcast_episodes to anon, authenticated;

create table if not exists public.podcast_playlists (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text,
  cover_url text,
  cover_video_url text,
  episode_ids uuid[] not null default '{}',
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.podcast_playlists enable row level security;
drop policy if exists "podcast_playlists: public read" on public.podcast_playlists;
create policy "podcast_playlists: public read" on public.podcast_playlists for select using (is_available = true);

create table if not exists public.podcast_likes (
  user_id uuid not null references auth.users (id) on delete cascade,
  episode_id uuid not null references public.podcast_episodes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, episode_id)
);
create table if not exists public.podcast_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  episode_id uuid not null references public.podcast_episodes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, episode_id)
);
alter table public.podcast_likes enable row level security;
alter table public.podcast_saves enable row level security;
drop policy if exists "podcast_likes: own" on public.podcast_likes;
create policy "podcast_likes: own" on public.podcast_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "podcast_saves: own" on public.podcast_saves;
create policy "podcast_saves: own" on public.podcast_saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Public like/save counts (numbers only, no user ids).
create or replace view public.podcast_stats as
  select e.id as episode_id,
    (select count(*) from public.podcast_likes l where l.episode_id = e.id)::int as likes,
    (select count(*) from public.podcast_saves s where s.episode_id = e.id)::int as saves
  from public.podcast_episodes e;
grant select on public.podcast_stats to anon, authenticated;
