-- HaruKorea Travel: travel videos (vlogs, guides, tips) with subtitles, chapters and a map spot; destinations by region;
-- written travel guides; suggested trips; channels, comments, likes, saves, subscriptions, favourite destinations;
-- and each learner's own trip plans. Video files live in the private "courses" bucket under travel/.

create table if not exists public.travel_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null, name_en text, avatar_url text,
  is_verified boolean not null default false, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.travel_destinations (
  id uuid primary key default gen_random_uuid(),
  name text not null, name_en text,
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  region text not null default 'other' check (region in ('asia', 'europe', 'america', 'africa', 'oceania', 'middle_east', 'other')),
  image_url text, description text, description_en text,
  is_popular boolean not null default false, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.travel_videos (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid references public.travel_channels (id) on delete set null,
  destination_id uuid references public.travel_destinations (id) on delete set null,
  category text not null default 'vlogs' check (category in ('vlogs', 'guides', 'tips')),
  title text not null, title_en text, description text, description_en text,
  tags text[] not null default '{}', thumbnail_url text, video_path text, duration_seconds numeric,
  transcript jsonb not null default '[]'::jsonb,
  chapters jsonb not null default '[]'::jsonb,
  place_name text, lat double precision, lng double precision,
  views int not null default 0,
  is_new boolean not null default false, is_featured boolean not null default false,
  is_available boolean not null default true, is_preview boolean not null default false,
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create index if not exists travel_videos_sort_idx on public.travel_videos (sort_order, created_at desc);
create table if not exists public.travel_guides (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'tips' check (kind in ('tips', 'itineraries', 'budget', 'packing', 'visa')),
  destination_id uuid references public.travel_destinations (id) on delete set null,
  title text not null, title_en text, body text, body_en text, cover_url text,
  is_available boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.travel_trips (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid references public.travel_destinations (id) on delete set null,
  title text not null, title_en text, subtitle text, subtitle_en text, cover_url text,
  days int, body text, body_en text, video_ids uuid[] not null default '{}',
  is_available boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.travel_channels enable row level security;
alter table public.travel_destinations enable row level security;
alter table public.travel_videos enable row level security;
alter table public.travel_guides enable row level security;
alter table public.travel_trips enable row level security;
drop policy if exists "travel_channels: read" on public.travel_channels;
create policy "travel_channels: read" on public.travel_channels for select using (true);
drop policy if exists "travel_destinations: read" on public.travel_destinations;
create policy "travel_destinations: read" on public.travel_destinations for select using (true);
drop policy if exists "travel_videos: read" on public.travel_videos;
create policy "travel_videos: read" on public.travel_videos for select using (is_available = true);
drop policy if exists "travel_guides: read" on public.travel_guides;
create policy "travel_guides: read" on public.travel_guides for select using (is_available = true);
drop policy if exists "travel_trips: read" on public.travel_trips;
create policy "travel_trips: read" on public.travel_trips for select using (is_available = true);

-- learners' own rows
create table if not exists public.travel_likes (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.travel_videos (id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, video_id)
);
create table if not exists public.travel_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.travel_videos (id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, video_id)
);
create table if not exists public.travel_subscriptions (
  user_id uuid not null references auth.users (id) on delete cascade,
  channel_id uuid not null references public.travel_channels (id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, channel_id)
);
create table if not exists public.travel_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  destination_id uuid not null references public.travel_destinations (id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, destination_id)
);
create table if not exists public.travel_comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.travel_videos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists travel_comments_video_idx on public.travel_comments (video_id, created_at desc);
-- a learner's own trip: dates, destination, a checklist of places/to-dos, saved videos
create table if not exists public.travel_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  destination_id uuid references public.travel_destinations (id) on delete set null,
  start_date date, end_date date,
  -- [{ "id": "...", "day": 1 | null, "text": "...", "done": false }]
  items jsonb not null default '[]'::jsonb,
  video_ids uuid[] not null default '{}',
  notes text,
  created_at timestamptz not null default now()
);
alter table public.travel_likes enable row level security;
alter table public.travel_saves enable row level security;
alter table public.travel_subscriptions enable row level security;
alter table public.travel_favorites enable row level security;
alter table public.travel_comments enable row level security;
alter table public.travel_plans enable row level security;
drop policy if exists "travel_likes: own" on public.travel_likes;
create policy "travel_likes: own" on public.travel_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "travel_saves: own" on public.travel_saves;
create policy "travel_saves: own" on public.travel_saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "travel_subscriptions: own" on public.travel_subscriptions;
create policy "travel_subscriptions: own" on public.travel_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "travel_favorites: own" on public.travel_favorites;
create policy "travel_favorites: own" on public.travel_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "travel_comments: read" on public.travel_comments;
create policy "travel_comments: read" on public.travel_comments for select using (true);
drop policy if exists "travel_comments: own insert" on public.travel_comments;
create policy "travel_comments: own insert" on public.travel_comments for insert with check (user_id = auth.uid());
drop policy if exists "travel_comments: own delete" on public.travel_comments;
create policy "travel_comments: own delete" on public.travel_comments for delete using (user_id = auth.uid());
drop policy if exists "travel_plans: own" on public.travel_plans;
create policy "travel_plans: own" on public.travel_plans for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- public counts (numbers only)
create or replace view public.travel_stats as
  select v.id as video_id,
    (select count(*) from public.travel_likes l where l.video_id = v.id)::int as likes,
    (select count(*) from public.travel_saves s where s.video_id = v.id)::int as saves,
    (select count(*) from public.travel_comments c where c.video_id = v.id)::int as comments
  from public.travel_videos v;
create or replace view public.travel_channel_stats as
  select c.id as channel_id, (select count(*) from public.travel_subscriptions s where s.channel_id = c.id)::int as subscribers
  from public.travel_channels c;
grant select on public.travel_stats, public.travel_channel_stats to anon, authenticated;

create or replace function public.travel_add_view(vid uuid) returns void language sql security definer set search_path = public as $$
  update public.travel_videos set views = views + 1 where id = vid and is_available;
$$;
revoke all on function public.travel_add_view(uuid) from public;
grant execute on function public.travel_add_view(uuid) to anon, authenticated;

-- banners on the travel home
alter table public.announcements drop constraint if exists announcements_placement_check;
alter table public.announcements add constraint announcements_placement_check check (placement in ('all', 'home', 'courses', 'music', 'podcast', 'food', 'travel'));
