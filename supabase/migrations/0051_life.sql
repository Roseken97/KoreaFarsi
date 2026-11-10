-- HaruKorea Life (living in Korea): videos (daily life, work, study, health, money, etiquette, facts, tech, transport)
-- with channels, Korean/Persian subtitles, chapters, source links, comments, likes, saves, subscriptions,
-- curated playlists (one can be the "Life in Korea Guide"), each learner's own playlists, and written articles
-- with bookmarks and view counts.
-- Video files live in the private "courses" bucket under life/ and stream through short-lived signed URLs.

create table if not exists public.life_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null, name_en text, avatar_url text,
  is_verified boolean not null default false, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.life_videos (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid references public.life_channels (id) on delete set null,
  category text not null default 'daily' check (category in ('daily', 'work', 'study', 'health', 'money', 'etiquette', 'facts', 'tech', 'transport')),
  title text not null, title_en text,
  description text, description_en text,
  tags text[] not null default '{}',
  thumbnail_url text, video_path text, duration_seconds numeric,
  -- subtitles: [{ "t": seconds | null, "ko": "...", "fa": "..." }]
  transcript jsonb not null default '[]'::jsonb,
  -- [{ "t": seconds, "title": "..." }]
  chapters jsonb not null default '[]'::jsonb,
  -- "Sources & links": [{ "title": "...", "url": "https://..." }]
  links jsonb not null default '[]'::jsonb,
  views int not null default 0,
  is_new boolean not null default false,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists life_videos_sort_idx on public.life_videos (sort_order, created_at desc);
create table if not exists public.life_playlists (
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

alter table public.life_channels enable row level security;
alter table public.life_videos enable row level security;
alter table public.life_playlists enable row level security;
drop policy if exists "life_channels: read" on public.life_channels;
create policy "life_channels: read" on public.life_channels for select using (true);
drop policy if exists "life_videos: read" on public.life_videos;
create policy "life_videos: read" on public.life_videos for select using (is_available = true);
drop policy if exists "life_playlists: read" on public.life_playlists;
create policy "life_playlists: read" on public.life_playlists for select using (is_available = true);

-- learners' own rows
create table if not exists public.life_likes (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.life_videos (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create table if not exists public.life_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.life_videos (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create table if not exists public.life_subscriptions (
  user_id uuid not null references auth.users (id) on delete cascade,
  channel_id uuid not null references public.life_channels (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, channel_id)
);
create table if not exists public.life_comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.life_videos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists life_comments_video_idx on public.life_comments (video_id, created_at desc);
create table if not exists public.life_user_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  video_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists life_user_lists_user_idx on public.life_user_lists (user_id, created_at desc);

alter table public.life_likes enable row level security;
alter table public.life_saves enable row level security;
alter table public.life_subscriptions enable row level security;
alter table public.life_comments enable row level security;
alter table public.life_user_lists enable row level security;
drop policy if exists "life_likes: own" on public.life_likes;
create policy "life_likes: own" on public.life_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "life_saves: own" on public.life_saves;
create policy "life_saves: own" on public.life_saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "life_subscriptions: own" on public.life_subscriptions;
create policy "life_subscriptions: own" on public.life_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "life_comments: read" on public.life_comments;
create policy "life_comments: read" on public.life_comments for select using (true);
drop policy if exists "life_comments: own insert" on public.life_comments;
create policy "life_comments: own insert" on public.life_comments for insert with check (user_id = auth.uid());
drop policy if exists "life_comments: own delete" on public.life_comments;
create policy "life_comments: own delete" on public.life_comments for delete using (user_id = auth.uid());
drop policy if exists "life_user_lists: own" on public.life_user_lists;
create policy "life_user_lists: own" on public.life_user_lists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- public counts (numbers only)
create or replace view public.life_stats as
  select v.id as video_id,
    (select count(*) from public.life_likes l where l.video_id = v.id)::int as likes,
    (select count(*) from public.life_saves s where s.video_id = v.id)::int as saves,
    (select count(*) from public.life_comments c where c.video_id = v.id)::int as comments
  from public.life_videos v;
create or replace view public.life_channel_stats as
  select c.id as channel_id, (select count(*) from public.life_subscriptions s where s.channel_id = c.id)::int as subscribers
  from public.life_channels c;
grant select on public.life_stats, public.life_channel_stats to anon, authenticated;

-- one view per call, counted on the server
create or replace function public.life_add_view(vid uuid) returns void language sql security definer set search_path = public as $$
  update public.life_videos set views = views + 1 where id = vid and is_available;
$$;
revoke all on function public.life_add_view(uuid) from public;
grant execute on function public.life_add_view(uuid) to anon, authenticated;

-- Articles ("Articles & info"): written guides with a cover, summary, body and reading time.
create table if not exists public.life_articles (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'daily' check (category in ('daily', 'work', 'study', 'health', 'money', 'etiquette', 'facts', 'tech', 'transport')),
  title text not null, title_en text,
  summary text, summary_en text,
  body text, body_en text,
  cover_url text,
  minutes int,
  views int not null default 0,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists life_articles_created_idx on public.life_articles (created_at desc);
alter table public.life_articles enable row level security;
drop policy if exists "life_articles: read" on public.life_articles;
create policy "life_articles: read" on public.life_articles for select using (is_available = true);
create table if not exists public.life_article_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.life_articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, article_id)
);
alter table public.life_article_saves enable row level security;
drop policy if exists "life_article_saves: own" on public.life_article_saves;
create policy "life_article_saves: own" on public.life_article_saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create or replace view public.life_article_stats as
  select a.id as article_id, (select count(*) from public.life_article_saves s where s.article_id = a.id)::int as saves
  from public.life_articles a;
grant select on public.life_article_stats to anon, authenticated;
create or replace function public.life_article_add_view(aid uuid) returns void language sql security definer set search_path = public as $$
  update public.life_articles set views = views + 1 where id = aid and is_available;
$$;
revoke all on function public.life_article_add_view(uuid) from public;
grant execute on function public.life_article_add_view(uuid) to anon, authenticated;

-- Banners on the HaruKorea Life home.
alter table public.announcements drop constraint if exists announcements_placement_check;
alter table public.announcements add constraint announcements_placement_check check (placement in ('all', 'home', 'courses', 'music', 'podcast', 'food', 'travel', 'culture', 'life'));
