-- Interactive practice (/practice): one row per user and practice lesson.
--
-- Lessons live in code (src/lib/practice/lessons.ts) and are identified by a short key such as
-- "alphabet-2"; a row exists once the learner has started or finished that lesson.
--   step         the exercise the learner reached (so the hub can show a lesson in progress)
--   best_score   best final score, 0–100, from a finished run
--   completed_at first time the lesson was finished (unlocks the next one)
--
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

create table if not exists public.practice_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_key text not null check (char_length(lesson_key) between 1 and 64),
  step smallint not null default 0 check (step >= 0),
  best_score smallint check (best_score between 0 and 100),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_key)
);

alter table public.practice_progress enable row level security;

drop policy if exists "practice_progress: owner full access" on public.practice_progress;
create policy "practice_progress: owner full access"
  on public.practice_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
