-- Mini Plus 30-day subscriptions. This is additive: legacy token subscriptions remain intact.
alter table public.ai_credit_plans
  add column if not exists currency text not null default 'toman',
  add column if not exists public_code text,
  add column if not exists public_label text,
  add column if not exists recommended boolean not null default false,
  add column if not exists public_chat_quota integer not null default 0,
  add column if not exists conversation_quota integer not null default 0,
  add column if not exists writing_53_quota integer not null default 0,
  add column if not exists writing_54_quota integer not null default 0;
create unique index if not exists ai_credit_plans_public_code_idx on public.ai_credit_plans(public_code) where public_code is not null;

alter table public.ai_credit_subscriptions
  add column if not exists public_chat_remaining integer,
  add column if not exists conversation_remaining integer,
  add column if not exists writing_53_remaining integer,
  add column if not exists writing_54_remaining integer;

create table if not exists public.ai_quota_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.ai_credit_subscriptions(id) on delete cascade,
  capability text not null check (capability in ('public_chat','conversation','writing_53','writing_54')),
  request_key text not null,
  status text not null default 'reserved' check (status in ('reserved','committed','released')),
  created_at timestamptz not null default now(),
  committed_at timestamptz,
  unique(user_id, request_key)
);
create index if not exists ai_quota_reservations_user_idx on public.ai_quota_reservations(user_id, created_at desc);
alter table public.ai_quota_reservations enable row level security;

create or replace function public.reserve_mini_quota(p_user_id uuid, p_capability text, p_request_key text)
returns table(ok boolean, reservation_id uuid, subscription_id uuid, reason text)
language plpgsql security definer set search_path to '' as $$
declare s public.ai_credit_subscriptions; r public.ai_quota_reservations;
begin
  select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key for update;
  if r.id is not null then return query select r.status in ('reserved','committed'), r.id, r.subscription_id, 'duplicate'::text; return; end if;
  select * into s from public.ai_credit_subscriptions
   where user_id=p_user_id and status='active' and starts_at <= now() and ends_at > now()
   order by ends_at asc for update skip locked limit 1;
  if s.id is null then return query select false, null::uuid, null::uuid, 'no_active_plan'::text; return; end if;
  if (case p_capability when 'public_chat' then s.public_chat_remaining when 'conversation' then s.conversation_remaining when 'writing_53' then s.writing_53_remaining when 'writing_54' then s.writing_54_remaining else 0 end) <= 0 then
    return query select false, null::uuid, s.id, 'quota_exhausted'::text; return;
  end if;
  update public.ai_credit_subscriptions set
    public_chat_remaining = case when p_capability='public_chat' then public_chat_remaining-1 else public_chat_remaining end,
    conversation_remaining = case when p_capability='conversation' then conversation_remaining-1 else conversation_remaining end,
    writing_53_remaining = case when p_capability='writing_53' then writing_53_remaining-1 else writing_53_remaining end,
    writing_54_remaining = case when p_capability='writing_54' then writing_54_remaining-1 else writing_54_remaining end
  where id=s.id;
  insert into public.ai_quota_reservations(user_id,subscription_id,capability,request_key) values(p_user_id,s.id,p_capability,p_request_key) returning * into r;
  return query select true,r.id,s.id,'reserved'::text;
end; $$;

create or replace function public.finish_mini_quota(p_reservation_id uuid, p_commit boolean)
returns boolean language plpgsql security definer set search_path to '' as $$
declare r public.ai_quota_reservations;
begin
 select * into r from public.ai_quota_reservations where id=p_reservation_id for update;
 if r.id is null or r.status <> 'reserved' then return false; end if;
 if p_commit then update public.ai_quota_reservations set status='committed',committed_at=now() where id=r.id;
 else
  update public.ai_credit_subscriptions set
   public_chat_remaining=case when r.capability='public_chat' then public_chat_remaining+1 else public_chat_remaining end,
   conversation_remaining=case when r.capability='conversation' then conversation_remaining+1 else conversation_remaining end,
   writing_53_remaining=case when r.capability='writing_53' then writing_53_remaining+1 else writing_53_remaining end,
   writing_54_remaining=case when r.capability='writing_54' then writing_54_remaining+1 else writing_54_remaining end where id=r.subscription_id;
  update public.ai_quota_reservations set status='released' where id=r.id;
 end if; return true;
end; $$;
revoke all on function public.reserve_mini_quota(uuid,text,text) from public, anon, authenticated;
revoke all on function public.finish_mini_quota(uuid,boolean) from public, anon, authenticated;
grant execute on function public.reserve_mini_quota(uuid,text,text) to service_role;
grant execute on function public.finish_mini_quota(uuid,boolean) to service_role;

-- Payment services call this only after their gateway verification. The payment id is unique,
-- so a repeated callback returns the original subscription and never grants twice.
create unique index if not exists ai_credit_sub_payment_order_idx on public.ai_credit_subscriptions(payment_order_id) where payment_order_id is not null;
create or replace function public.activate_mini_subscription(p_user_id uuid, p_plan_code text, p_payment_order_id uuid)
returns uuid language plpgsql security definer set search_path to '' as $$
declare p public.ai_credit_plans; existing uuid; new_id uuid;
begin
 select id into existing from public.ai_credit_subscriptions where payment_order_id=p_payment_order_id;
 if existing is not null then return existing; end if;
 select * into p from public.ai_credit_plans where public_code=p_plan_code and active=true;
 if p.id is null then raise exception 'unknown_or_inactive_mini_plan'; end if;
 insert into public.ai_credit_subscriptions(user_id,plan_id,plan_name,granted_tokens,ends_at,status,source,payment_order_id,public_chat_remaining,conversation_remaining,writing_53_remaining,writing_54_remaining)
 values(p_user_id,p.id,p.name,1,now()+make_interval(days=>p.duration_days),'active','purchase',p_payment_order_id,p.public_chat_quota,p.conversation_quota,p.writing_53_quota,p.writing_54_quota)
 returning id into new_id;
 return new_id;
end; $$;
revoke all on function public.activate_mini_subscription(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.activate_mini_subscription(uuid,text,uuid) to service_role;

insert into public.ai_credit_plans(name,name_en,price,tokens,duration_days,active,sort_order,public_code,public_label,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota)
values
 ('مینی استارتر','Mini Starter',449000,1,30,true,10,'mini-starter','استارتر',false,150,40,4,2),
 ('مینی پلاس','Mini Plus',849000,1,30,true,11,'mini-plus','پلاس',true,150,90,10,5),
 ('مینی پرو','Mini Pro',1290000,1,30,true,12,'mini-pro','پرو',false,150,150,15,10)
on conflict (public_code) where public_code is not null do nothing;
