-- HaruKorea Food: video hub (mukbang, recipes, desserts, food reviews) with channels, topics, Persian/Korean
-- subtitles, likes/dislikes, saves, channel subscriptions, view counts and curated playlists.
-- Video files live in the private "courses" bucket under food/ and stream through short-lived signed URLs.

create table if not exists public.food_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text,
  avatar_url text,
  description text,
  is_verified boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.food_topics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.food_videos (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid references public.food_channels (id) on delete set null,
  topic_id uuid references public.food_topics (id) on delete set null,
  category text not null default 'mukbang' check (category in ('mukbang', 'recipes', 'desserts', 'reviews')),
  title text not null,
  title_en text,
  description text,
  description_en text,
  tags text[] not null default '{}',
  thumbnail_url text,
  video_path text,
  duration_seconds numeric,
  -- subtitles: [{ "t": seconds | null, "ko": "...", "fa": "..." }]
  transcript jsonb not null default '[]'::jsonb,
  views int not null default 0,
  is_new boolean not null default false,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists food_videos_sort_idx on public.food_videos (sort_order, created_at desc);
create table if not exists public.food_playlists (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text,
  cover_url text,
  video_ids uuid[] not null default '{}',
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.food_channels enable row level security;
alter table public.food_topics enable row level security;
alter table public.food_videos enable row level security;
alter table public.food_playlists enable row level security;
drop policy if exists "food_channels: read" on public.food_channels;
create policy "food_channels: read" on public.food_channels for select using (true);
drop policy if exists "food_topics: read" on public.food_topics;
create policy "food_topics: read" on public.food_topics for select using (true);
drop policy if exists "food_videos: read" on public.food_videos;
create policy "food_videos: read" on public.food_videos for select using (is_available = true);
drop policy if exists "food_playlists: read" on public.food_playlists;
create policy "food_playlists: read" on public.food_playlists for select using (is_available = true);

-- learners' own rows
create table if not exists public.food_reactions (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.food_videos (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create table if not exists public.food_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.food_videos (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create table if not exists public.food_subscriptions (
  user_id uuid not null references auth.users (id) on delete cascade,
  channel_id uuid not null references public.food_channels (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, channel_id)
);
alter table public.food_reactions enable row level security;
alter table public.food_saves enable row level security;
alter table public.food_subscriptions enable row level security;
drop policy if exists "food_reactions: own" on public.food_reactions;
create policy "food_reactions: own" on public.food_reactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "food_saves: own" on public.food_saves;
create policy "food_saves: own" on public.food_saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "food_subscriptions: own" on public.food_subscriptions;
create policy "food_subscriptions: own" on public.food_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- public counts (numbers only)
create or replace view public.food_stats as
  select v.id as video_id,
    (select count(*) from public.food_reactions r where r.video_id = v.id and r.value = 1)::int as likes,
    (select count(*) from public.food_saves s where s.video_id = v.id)::int as saves
  from public.food_videos v;
create or replace view public.food_channel_stats as
  select c.id as channel_id, (select count(*) from public.food_subscriptions s where s.channel_id = c.id)::int as subscribers
  from public.food_channels c;
grant select on public.food_stats, public.food_channel_stats to anon, authenticated;

-- one view per call, counted on the server
create or replace function public.food_add_view(vid uuid) returns void language sql security definer set search_path = public as $$
  update public.food_videos set views = views + 1 where id = vid and is_available;
$$;
revoke all on function public.food_add_view(uuid) from public;
grant execute on function public.food_add_view(uuid) to anon, authenticated;
