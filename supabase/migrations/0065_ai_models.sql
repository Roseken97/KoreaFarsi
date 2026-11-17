-- Which AI model each part of the app uses, chosen on Admin → AI usage. Only the server reads or writes it.
create table if not exists public.ai_models (
  mode text primary key check (mode in ('ask', 'talk', 'coach', 'vocab')),
  model text not null check (length(model) between 3 and 100),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.ai_models enable row level security;
