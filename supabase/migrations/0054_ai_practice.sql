-- AI Hub practice modes besides shadowing: Listening (a video clip, then a question), Speaking (a prompt to answer
-- aloud, compared with a model answer) and Grammar (a pattern, its explanation, examples and a short quiz).
-- Everything is read-only content for learners; progress per item is kept in one shared table.

create table if not exists public.listen_lessons (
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
create table if not exists public.listen_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.listen_lessons (id) on delete cascade,
  position int not null default 1,
  question_fa text not null,
  question_ko text,
  -- ["option 1", "option 2", ...]
  options jsonb not null default '[]'::jsonb,
  answer int not null default 0,
  explanation_fa text,
  start_s numeric not null default 0,
  end_s numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists listen_questions_lesson_idx on public.listen_questions (lesson_id, position);

create table if not exists public.speak_topics (
  id uuid primary key default gen_random_uuid(),
  topic_no int not null default 1,
  title text not null,
  title_fa text,
  subtitle_fa text,
  banner_url text,
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.speak_prompts (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.speak_topics (id) on delete cascade,
  position int not null default 1,
  prompt_fa text not null,
  prompt_ko text,
  sample_ko text not null,
  romanization text,
  sample_fa text,
  created_at timestamptz not null default now()
);
create index if not exists speak_prompts_topic_idx on public.speak_prompts (topic_id, position);

create table if not exists public.grammar_points (
  id uuid primary key default gen_random_uuid(),
  level text not null default 'beginner' check (level in ('beginner', 'elementary', 'intermediate', 'advanced')),
  pattern text not null,            -- e.g. 은/는
  title_fa text,
  summary_fa text,
  body_fa text,
  -- [{ "ko": "...", "romanization": "...", "fa": "..." }]
  examples jsonb not null default '[]'::jsonb,
  -- [{ "question": "...", "options": ["..."], "answer": 0 }]
  quiz jsonb not null default '[]'::jsonb,
  banner_url text,
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.listen_lessons enable row level security;
alter table public.listen_questions enable row level security;
alter table public.speak_topics enable row level security;
alter table public.speak_prompts enable row level security;
alter table public.grammar_points enable row level security;
drop policy if exists "listen_lessons: read" on public.listen_lessons;
create policy "listen_lessons: read" on public.listen_lessons for select using (is_available = true);
drop policy if exists "listen_questions: read" on public.listen_questions;
create policy "listen_questions: read" on public.listen_questions for select using (exists (select 1 from public.listen_lessons l where l.id = lesson_id and l.is_available));
drop policy if exists "speak_topics: read" on public.speak_topics;
create policy "speak_topics: read" on public.speak_topics for select using (is_available = true);
drop policy if exists "speak_prompts: read" on public.speak_prompts;
create policy "speak_prompts: read" on public.speak_prompts for select using (exists (select 1 from public.speak_topics t where t.id = topic_id and t.is_available));
drop policy if exists "grammar_points: read" on public.grammar_points;
create policy "grammar_points: read" on public.grammar_points for select using (is_available = true);

-- one row per learner and item: kind is 'listen' | 'speak' | 'grammar'; score is the number of correct answers (listen, grammar)
create table if not exists public.ai_practice_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('listen', 'speak', 'grammar')),
  item_id uuid not null,
  done boolean not null default false,
  score int,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, item_id)
);
alter table public.ai_practice_progress enable row level security;
drop policy if exists "ai_practice_progress: own" on public.ai_practice_progress;
create policy "ai_practice_progress: own" on public.ai_practice_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
