-- User-facing AI credits: plans, subscriptions and an auditable per-request ledger.
create table if not exists public.ai_credit_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text,
  price bigint not null default 0 check (price >= 0),
  tokens bigint not null check (tokens > 0),
  duration_days integer not null default 30 check (duration_days > 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.ai_credit_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid references public.ai_credit_plans(id) on delete set null,
  plan_name text not null,
  granted_tokens bigint not null check (granted_tokens >= 0),
  used_tokens bigint not null default 0 check (used_tokens >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status text not null default 'active' check (status in ('pending','active','expired','cancelled')),
  source text not null default 'purchase',
  payment_order_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists ai_credit_sub_user_idx on public.ai_credit_subscriptions(user_id, ends_at desc);
create table if not exists public.ai_credit_ledger (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null,
  subscription_id uuid references public.ai_credit_subscriptions(id) on delete set null,
  service text not null check (service in ('chatbot','translator')),
  mode text,
  model text,
  source text not null check (source in ('free','subscription','admin')),
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cache_read_tokens integer not null default 0,
  cache_write_tokens integer not null default 0,
  total_tokens bigint generated always as (input_tokens + output_tokens + cache_read_tokens + cache_write_tokens) stored,
  question text,
  ok boolean not null default true,
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists ai_credit_ledger_user_idx on public.ai_credit_ledger(user_id, created_at desc);
alter table public.ai_credit_plans enable row level security;
alter table public.ai_credit_subscriptions enable row level security;
alter table public.ai_credit_ledger enable row level security;

-- Service-role only for now: plans and balances are controlled by the app's server/admin actions.
create or replace function public.ai_credit_summary(p_user_id uuid)
returns table(granted_tokens bigint, used_tokens bigint, remaining_tokens bigint, active_subscriptions bigint)
language sql stable set search_path to '' as $$
  select coalesce(sum(s.granted_tokens),0), coalesce(sum(s.used_tokens),0),
    coalesce(sum(greatest(0, s.granted_tokens-s.used_tokens)),0), count(*)
  from public.ai_credit_subscriptions s
  where s.user_id=p_user_id and s.status='active' and s.ends_at>now();
$$;
revoke all on function public.ai_credit_summary(uuid) from public, anon, authenticated;
grant execute on function public.ai_credit_summary(uuid) to service_role;
