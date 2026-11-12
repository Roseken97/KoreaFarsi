-- Vocabulary review: the words taught in course lessons, enriched for review (meaning, pronunciation, examples,
-- collocations, a sentence to transform, a sentence to create), drafted by AI from the admin's own source text
-- (standard vocabulary books) and published only after the admin approves them. Learners review the words of the
-- lessons they finished, on a spaced-repetition schedule.

create table if not exists public.vocab_items (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.course_lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  position int not null default 0,
  ko text not null,
  -- the structured review content (shape in src/lib/vocab/types.ts)
  content jsonb not null default '{}'::jsonb,
  -- what the admin pasted for this word, kept so a draft can be made again
  source_text text,
  status text not null default 'draft' check (status in ('draft', 'approved')),
  -- true once the admin changed the draft by hand: a new AI draft never replaces it silently
  edited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lesson_id, ko)
);
create index if not exists vocab_items_lesson_idx on public.vocab_items (lesson_id, position);
create index if not exists vocab_items_course_idx on public.vocab_items (course_id, status);
-- teaching material: read only through the server (service role), like lesson content
alter table public.vocab_items enable row level security;

-- one row per learner and word: where it is in the review schedule
create table if not exists public.vocab_reviews (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references public.vocab_items (id) on delete cascade,
  box int not null default 0,                 -- 0 = new … 5 = long-term
  due_at timestamptz not null default now(),
  correct int not null default 0,
  wrong int not null default 0,
  self_level int,                             -- 0 recognise · 1 know the meaning · 2 use in a sentence · 3 use in conversation
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index if not exists vocab_reviews_due_idx on public.vocab_reviews (user_id, due_at);
alter table public.vocab_reviews enable row level security;
drop policy if exists "vocab_reviews: own" on public.vocab_reviews;
create policy "vocab_reviews: own" on public.vocab_reviews for all using (user_id = auth.uid()) with check (user_id = auth.uid());

