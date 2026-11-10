-- Korea Story: Korean books read aloud. Each chapter has one narration (private "courses" bucket under story/),
-- Korean/Persian lines with timings (LRC) and 16:9 page frames with start times, so the reader turns the page
-- and colours the text as the narration plays. Learners keep favourites, their place in each book, bookmarks
-- and notes.

create table if not exists public.story_books (
  id uuid primary key default gen_random_uuid(),
  title text not null,               -- Korean title (어린 왕자)
  title_fa text, title_en text,
  author text, author_fa text,
  narrator text,
  category text not null default 'short' check (category in ('novel', 'short', 'classic', 'kids')),
  description text, description_en text,
  cover_url text,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_available boolean not null default true,
  is_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.story_chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.story_books (id) on delete cascade,
  number int not null default 1,
  title text, title_fa text,
  audio_path text,
  duration_seconds numeric,
  -- lines: [{ "t": seconds | null, "ko": "...", "fa": "..." }]
  transcript jsonb not null default '[]'::jsonb,
  -- 16:9 frames: [{ "t": seconds, "image": "https://..." }]
  pages jsonb not null default '[]'::jsonb,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists story_chapters_book_idx on public.story_chapters (book_id, number);

alter table public.story_books enable row level security;
alter table public.story_chapters enable row level security;
drop policy if exists "story_books: read" on public.story_books;
create policy "story_books: read" on public.story_books for select using (is_available = true);
drop policy if exists "story_chapters: read" on public.story_chapters;
create policy "story_chapters: read" on public.story_chapters for select using (is_available = true);

-- learners' own rows
create table if not exists public.story_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid not null references public.story_books (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);
create table if not exists public.story_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid not null references public.story_books (id) on delete cascade,
  chapter_id uuid not null references public.story_chapters (id) on delete cascade,
  position numeric not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);
-- a bookmark is a mark without a note
create table if not exists public.story_marks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  chapter_id uuid not null references public.story_chapters (id) on delete cascade,
  page int not null default 0,
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists story_marks_user_idx on public.story_marks (user_id, chapter_id);
alter table public.story_favorites enable row level security;
alter table public.story_progress enable row level security;
alter table public.story_marks enable row level security;
drop policy if exists "story_favorites: own" on public.story_favorites;
create policy "story_favorites: own" on public.story_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "story_progress: own" on public.story_progress;
create policy "story_progress: own" on public.story_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "story_marks: own" on public.story_marks;
create policy "story_marks: own" on public.story_marks for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Banners on the Korea Story home.
alter table public.announcements drop constraint if exists announcements_placement_check;
alter table public.announcements add constraint announcements_placement_check check (placement in ('all', 'home', 'courses', 'music', 'podcast', 'food', 'travel', 'culture', 'life', 'story'));
