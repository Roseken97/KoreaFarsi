-- AI help inside the smart practice: explanations of a mistake, shared by every learner who makes the same one
-- (written once by the AI, then reused), and a "practice" entry in the per-section model choice and usage log.
create table if not exists public.practice_explanations (
  key text primary key check (char_length(key) between 3 and 120),
  locale text not null default 'fa',
  body text not null,
  model text,
  created_at timestamptz not null default now()
);
alter table public.practice_explanations enable row level security;

alter table public.ai_usage drop constraint if exists ai_usage_mode_check;
alter table public.ai_usage add constraint ai_usage_mode_check check (mode in ('ask', 'talk', 'coach', 'vocab', 'practice'));
alter table public.ai_models drop constraint if exists ai_models_mode_check;
alter table public.ai_models add constraint ai_models_mode_check check (mode in ('ask', 'talk', 'coach', 'vocab', 'practice'));
