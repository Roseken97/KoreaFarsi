-- HaruKorea Culture: video hub (history, heritage, traditions, arts & media, cuisine, modern life) with channels,
-- Korean/Persian subtitles shown as a transcript, chapters, comments, likes, saves, channel subscriptions,
-- curated playlists (one can be the "Korean Culture Guide") and each learner's own playlists.
-- Video files live in the private "courses" bucket under culture/ and stream through short-lived signed URLs.

create table if not exists public.culture_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null, name_en text, avatar_url text,
  is_verified boolean not null default false, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.culture_videos (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid references public.culture_channels (id) on delete set null,
  category text not null default 'history' check (category in ('history', 'heritage', 'traditions', 'arts', 'cuisine', 'modern')),
  title text not null, title_en text,
  description text, description_en text,
  tags text[] not null default '{}',
  thumbnail_url text, video_path text, duration_seconds numeric,
  -- subtitles: [{ "t": seconds | null, "ko": "...", "fa": "..." }]
  transcript jsonb not null default '[]'::jsonb,
  -- [{ "t": seconds, "title": "..." }]
  chapters jsonb not null default '[]'::jsonb,
  views int not null default 0,
  is_new boolean not null default false,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists culture_videos_sort_idx on public.culture_videos (sort_order, created_at desc);
create table if not exists public.culture_playlists (
  id uuid primary key default gen_random_uuid(),
  title text not null, title_en text,
  subtitle text, subtitle_en text,
  cover_url text,
  video_ids uuid[] not null default '{}',
  is_guide boolean not null default false,
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.culture_channels enable row level security;
alter table public.culture_videos enable row level security;
alter table public.culture_playlists enable row level security;
drop policy if exists "culture_channels: read" on public.culture_channels;
create policy "culture_channels: read" on public.culture_channels for select using (true);
drop policy if exists "culture_videos: read" on public.culture_videos;
create policy "culture_videos: read" on public.culture_videos for select using (is_available = true);
drop policy if exists "culture_playlists: read" on public.culture_playlists;
create policy "culture_playlists: read" on public.culture_playlists for select using (is_available = true);

-- learners' own rows
create table if not exists public.culture_likes (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.culture_videos (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create table if not exists public.culture_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.culture_videos (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create table if not exists public.culture_subscriptions (
  user_id uuid not null references auth.users (id) on delete cascade,
  channel_id uuid not null references public.culture_channels (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, channel_id)
);
create table if not exists public.culture_comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.culture_videos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists culture_comments_video_idx on public.culture_comments (video_id, created_at desc);
create table if not exists public.culture_user_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  video_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists culture_user_lists_user_idx on public.culture_user_lists (user_id, created_at desc);

alter table public.culture_likes enable row level security;
alter table public.culture_saves enable row level security;
alter table public.culture_subscriptions enable row level security;
alter table public.culture_comments enable row level security;
alter table public.culture_user_lists enable row level security;
drop policy if exists "culture_likes: own" on public.culture_likes;
create policy "culture_likes: own" on public.culture_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "culture_saves: own" on public.culture_saves;
create policy "culture_saves: own" on public.culture_saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "culture_subscriptions: own" on public.culture_subscriptions;
create policy "culture_subscriptions: own" on public.culture_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "culture_comments: read" on public.culture_comments;
create policy "culture_comments: read" on public.culture_comments for select using (true);
drop policy if exists "culture_comments: own insert" on public.culture_comments;
create policy "culture_comments: own insert" on public.culture_comments for insert with check (user_id = auth.uid());
drop policy if exists "culture_comments: own delete" on public.culture_comments;
create policy "culture_comments: own delete" on public.culture_comments for delete using (user_id = auth.uid());
drop policy if exists "culture_user_lists: own" on public.culture_user_lists;
create policy "culture_user_lists: own" on public.culture_user_lists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- public counts (numbers only)
create or replace view public.culture_stats as
  select v.id as video_id,
    (select count(*) from public.culture_likes l where l.video_id = v.id)::int as likes,
    (select count(*) from public.culture_saves s where s.video_id = v.id)::int as saves,
    (select count(*) from public.culture_comments c where c.video_id = v.id)::int as comments
  from public.culture_videos v;
create or replace view public.culture_channel_stats as
  select c.id as channel_id, (select count(*) from public.culture_subscriptions s where s.channel_id = c.id)::int as subscribers
  from public.culture_channels c;
grant select on public.culture_stats, public.culture_channel_stats to anon, authenticated;

-- one view per call, counted on the server
create or replace function public.culture_add_view(vid uuid) returns void language sql security definer set search_path = public as $$
  update public.culture_videos set views = views + 1 where id = vid and is_available;
$$;
revoke all on function public.culture_add_view(uuid) from public;
grant execute on function public.culture_add_view(uuid) to anon, authenticated;

-- Banners on the HaruKorea Culture home.
alter table public.announcements drop constraint if exists announcements_placement_check;
alter table public.announcements add constraint announcements_placement_check check (placement in ('all', 'home', 'courses', 'music', 'podcast', 'food', 'travel', 'culture'));
