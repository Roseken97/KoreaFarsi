-- Generated, three-stage practice on lesson practice cards.
-- course_lessons.practice_set: what the admin chose (letters of the lesson, review letters, counts, pass mark); the app
-- builds random exercises from it on every run. Like the other teaching material it is read with the service role.
alter table public.course_lessons add column if not exists practice_set jsonb;

-- How each learner does on each letter / syllable, so the next run brings the weak ones more often.
create table if not exists public.practice_item_stats (
  user_id uuid not null references auth.users (id) on delete cascade,
  item text not null check (char_length(item) between 1 and 8),
  seen integer not null default 0,
  wrong integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table public.practice_item_stats enable row level security;
drop policy if exists "practice_item_stats: owner full access" on public.practice_item_stats;
create policy "practice_item_stats: owner full access"
  on public.practice_item_stats for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
