-- Korea Story: each chapter (فصل) has episodes (اپیزود, at least 10 planned), and each episode has short pages
-- (at least 20 planned): a few lines of Korean/Persian text, an optional 16:9 picture and the page's own voice.
-- Narration files live in the private "courses" bucket under story/, served by signed URLs from the server.

create table if not exists public.story_episodes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.story_chapters (id) on delete cascade,
  number int not null default 1,
  title text,
  title_fa text,
  -- pages that have content; kept by the admin actions so lists don't have to count them
  page_count int not null default 0,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists story_episodes_chapter_idx on public.story_episodes (chapter_id, number);

create table if not exists public.story_pages (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null references public.story_episodes (id) on delete cascade,
  position int not null default 1,
  text_ko text,
  text_fa text,
  image_url text,
  audio_path text,
  duration_seconds numeric,
  created_at timestamptz not null default now()
);
create index if not exists story_pages_episode_idx on public.story_pages (episode_id, position);

alter table public.story_episodes enable row level security;
alter table public.story_pages enable row level security;
drop policy if exists "story_episodes: read" on public.story_episodes;
create policy "story_episodes: read" on public.story_episodes for select using (is_available = true);
-- pages are read only through the server (service role), which also signs the audio URLs

-- where a learner is inside an episode
alter table public.story_progress add column if not exists episode_id uuid references public.story_episodes (id) on delete set null;
alter table public.story_progress add column if not exists page_index int;
