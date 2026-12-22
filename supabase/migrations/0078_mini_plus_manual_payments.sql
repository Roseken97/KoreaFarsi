-- Manual Mini Plus purchase requests; quotas and duration are frozen when the
-- request is submitted, so later plan edits never change a pending purchase.
alter table public.ai_credit_subscriptions
  add column if not exists manual_request_id uuid;
create unique index if not exists ai_credit_sub_manual_request_idx
  on public.ai_credit_subscriptions(manual_request_id) where manual_request_id is not null;

create table if not exists public.ai_manual_mini_plan_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.ai_credit_plans(id) on delete restrict,
  plan_code text not null,
  plan_name text not null,
  price_toman bigint not null check (price_toman > 0),
  duration_days integer not null check (duration_days > 0),
  public_chat_quota integer not null,
  conversation_quota integer not null,
  writing_53_quota integer not null,
  writing_54_quota integer not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  subscription_id uuid references public.ai_credit_subscriptions(id) on delete set null
);
create index if not exists ai_manual_mini_requests_admin_idx
  on public.ai_manual_mini_plan_requests(status, created_at desc);
create unique index if not exists ai_manual_mini_one_pending_per_user_plan_idx
  on public.ai_manual_mini_plan_requests(user_id, plan_code) where status='pending';
alter table public.ai_manual_mini_plan_requests enable row level security;
revoke all on public.ai_manual_mini_plan_requests from public, anon, authenticated;

create or replace function public.approve_manual_mini_plan_request(p_request_id uuid, p_admin_id uuid)
returns uuid language plpgsql security definer set search_path to '' as $$
declare r public.ai_manual_mini_plan_requests; new_id uuid;
begin
 select * into r from public.ai_manual_mini_plan_requests where id=p_request_id for update;
 if r.id is null then raise exception 'manual_mini_request_not_found'; end if;
 if r.status='approved' and r.subscription_id is not null then return r.subscription_id; end if;
 if r.status <> 'pending' then raise exception 'manual_mini_request_not_pending'; end if;
 insert into public.ai_credit_subscriptions(user_id,plan_id,plan_name,granted_tokens,ends_at,status,source,manual_request_id,public_chat_remaining,conversation_remaining,writing_53_remaining,writing_54_remaining)
 values(r.user_id,r.plan_id,r.plan_name,1,now()+make_interval(days=>r.duration_days),'active','manual_payment',r.id,r.public_chat_quota,r.conversation_quota,r.writing_53_quota,r.writing_54_quota)
 returning id into new_id;
 update public.ai_manual_mini_plan_requests set status='approved', reviewed_at=now(), reviewed_by=p_admin_id, subscription_id=new_id where id=r.id;
 return new_id;
end; $$;
revoke all on function public.approve_manual_mini_plan_request(uuid,uuid) from public, anon, authenticated;
grant execute on function public.approve_manual_mini_plan_request(uuid,uuid) to service_role;
