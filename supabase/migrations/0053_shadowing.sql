-- Shadowing (AI Hub): short lessons with a native-speaker video. Each lesson lists its sentences with start/end
-- times in the video; a learner's progress per sentence (listened, repeated, written) is kept per user.

create table if not exists public.shadow_lessons (
  id uuid primary key default gen_random_uuid(),
  lesson_no int not null default 1,
  title text not null,
  title_fa text,
  subtitle_fa text,
  video_path text,
  poster_url text,
  banner_url text,
  duration_seconds numeric,
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.shadow_sentences (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.shadow_lessons (id) on delete cascade,
  position int not null default 1,
  ko text not null,
  romanization text,
  fa text,
  start_s numeric not null default 0,
  end_s numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists shadow_sentences_lesson_idx on public.shadow_sentences (lesson_id, position);

alter table public.shadow_lessons enable row level security;
alter table public.shadow_sentences enable row level security;
drop policy if exists "shadow_lessons: read" on public.shadow_lessons;
create policy "shadow_lessons: read" on public.shadow_lessons for select using (is_available = true);
drop policy if exists "shadow_sentences: read" on public.shadow_sentences;
create policy "shadow_sentences: read" on public.shadow_sentences for select using (
  exists (select 1 from public.shadow_lessons l where l.id = lesson_id and l.is_available)
);

create table if not exists public.shadow_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  sentence_id uuid not null references public.shadow_sentences (id) on delete cascade,
  listened boolean not null default false,
  repeated boolean not null default false,
  written boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, sentence_id)
);
alter table public.shadow_progress enable row level security;
drop policy if exists "shadow_progress: own" on public.shadow_progress;
create policy "shadow_progress: own" on public.shadow_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
