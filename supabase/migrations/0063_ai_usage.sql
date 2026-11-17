-- AI token accounting: one row per AI call (chat question, conversation turn, voice coach, vocabulary drafts),
-- plus the admin's token budget. Only the server (service role) reads or writes these; the admin page shows them.

create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null, -- null for guests and admin tools
  session_id text,
  mode text not null check (mode in ('ask', 'talk', 'coach', 'vocab')),
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cache_read_tokens integer not null default 0,
  cache_write_tokens integer not null default 0,
  ok boolean not null default true
);
create index if not exists ai_usage_created_idx on public.ai_usage (created_at desc);
create index if not exists ai_usage_user_idx on public.ai_usage (user_id, created_at desc);
alter table public.ai_usage enable row level security;
-- no policies: nobody reads or writes it through the API

-- A single row: how many tokens were bought, from when they count, and an optional note (plan, price).
create table if not exists public.ai_budget (
  id smallint primary key default 1 check (id = 1),
  token_budget bigint not null default 0,
  counted_since timestamptz not null default now(),
  note text,
  updated_at timestamptz not null default now()
);
alter table public.ai_budget enable row level security;

-- Totals per Tehran calendar day and mode, from a moment on.
create or replace function public.ai_usage_daily(p_since timestamptz)
returns table (day date, mode text, calls bigint, input_tokens bigint, output_tokens bigint, cache_read_tokens bigint, cache_write_tokens bigint, people bigint)
language sql
stable
set search_path to ''
as $$
  select (u.created_at at time zone 'Asia/Tehran')::date as day,
         u.mode,
         count(*) as calls,
         coalesce(sum(u.input_tokens), 0)::bigint,
         coalesce(sum(u.output_tokens), 0)::bigint,
         coalesce(sum(u.cache_read_tokens), 0)::bigint,
         coalesce(sum(u.cache_write_tokens), 0)::bigint,
         count(distinct coalesce(u.user_id::text, u.session_id)) as people
  from public.ai_usage u
  where u.created_at >= p_since
  group by 1, 2
  order by 1, 2;
$$;

-- Everything since a moment: calls, tokens, and how many members / guests used the AI.
create or replace function public.ai_usage_total(p_since timestamptz)
returns table (calls bigint, input_tokens bigint, output_tokens bigint, cache_read_tokens bigint, cache_write_tokens bigint, members bigint, guests bigint, failed bigint)
language sql
stable
set search_path to ''
as $$
  select count(*),
         coalesce(sum(input_tokens), 0)::bigint,
         coalesce(sum(output_tokens), 0)::bigint,
         coalesce(sum(cache_read_tokens), 0)::bigint,
         coalesce(sum(cache_write_tokens), 0)::bigint,
         count(distinct user_id),
         count(distinct session_id) filter (where user_id is null),
         count(*) filter (where not ok)
  from public.ai_usage
  where created_at >= p_since;
$$;

-- The members who used the most tokens since a moment.
create or replace function public.ai_usage_top_users(p_since timestamptz, p_limit integer default 10)
returns table (user_id uuid, calls bigint, tokens bigint, last_at timestamptz)
language sql
stable
set search_path to ''
as $$
  select user_id, count(*), coalesce(sum(input_tokens + output_tokens + cache_read_tokens + cache_write_tokens), 0)::bigint, max(created_at)
  from public.ai_usage
  where created_at >= p_since and user_id is not null
  group by user_id
  order by 3 desc
  limit greatest(1, least(p_limit, 50));
$$;

revoke all on function public.ai_usage_daily(timestamptz) from public, anon, authenticated;
revoke all on function public.ai_usage_total(timestamptz) from public, anon, authenticated;
revoke all on function public.ai_usage_top_users(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.ai_usage_daily(timestamptz) to service_role;
grant execute on function public.ai_usage_total(timestamptz) to service_role;
grant execute on function public.ai_usage_top_users(timestamptz, integer) to service_role;
