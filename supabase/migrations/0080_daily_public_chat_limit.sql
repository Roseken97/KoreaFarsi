-- Public chat is available without a monthly plan quota, with a shared per-user
-- daily cap of 20 successful/in-flight replies. A failed provider call releases it.
create table if not exists public.ai_public_chat_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  used_count integer not null default 0 check (used_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);
alter table public.ai_public_chat_daily_usage enable row level security;
revoke all on table public.ai_public_chat_daily_usage from public, anon, authenticated;

alter table public.ai_quota_reservations add column if not exists daily_chat_date date;
update public.ai_mini_trials set public_chat_remaining=0 where public_chat_remaining<>0;
update public.ai_credit_plans set public_chat_quota=20,updated_at=now()
  where public_code in ('mini-starter','mini-plus','mini-pro');

create or replace function public.reserve_mini_quota(p_user_id uuid, p_capability text, p_request_key text)
returns table(ok boolean, reservation_id uuid, subscription_id uuid, reason text)
language plpgsql security definer set search_path to '' as $$
declare
  s public.ai_credit_subscriptions;
  t public.ai_mini_trials;
  r public.ai_quota_reservations;
  chat_usage public.ai_public_chat_daily_usage;
  v_id uuid;
  v_available integer;
  v_usage_date date;
begin
  if p_capability not in ('public_chat','conversation','writing_53','writing_54') then
    return query select false, null::uuid, null::uuid, 'invalid_capability'::text; return;
  end if;
  select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key for update;
  if r.id is not null then return query select r.status in ('reserved','committed'), r.id, r.subscription_id, 'duplicate'::text; return; end if;

  -- Daily public chat is independent from trial and paid-plan quotas.
  if p_capability='public_chat' then
    v_usage_date := (now() at time zone 'Asia/Tehran')::date;
    insert into public.ai_public_chat_daily_usage(user_id,usage_date) values(p_user_id,v_usage_date)
      on conflict (user_id,usage_date) do nothing;
    select * into chat_usage from public.ai_public_chat_daily_usage where user_id=p_user_id and usage_date=v_usage_date for update;
    if chat_usage.used_count >= 20 then return query select false,null::uuid,null::uuid,'daily_limit'::text; return; end if;
    insert into public.ai_quota_reservations(user_id,capability,request_key,daily_chat_date)
      values(p_user_id,'public_chat',p_request_key,v_usage_date)
      on conflict (user_id,request_key) do nothing returning id into v_id;
    if v_id is null then
      select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key;
      return query select r.status in ('reserved','committed'),r.id,r.subscription_id,'duplicate'::text; return;
    end if;
    update public.ai_public_chat_daily_usage set used_count=used_count+1,updated_at=now()
      where user_id=p_user_id and usage_date=v_usage_date;
    return query select true,v_id,null::uuid,'daily_reserved'::text; return;
  end if;

  select * into s from public.ai_credit_subscriptions
   where user_id=p_user_id and status='active' and starts_at <= now() and ends_at > now()
   order by ends_at asc limit 1 for update;
  if s.id is not null then
    v_available := case p_capability when 'conversation' then s.conversation_remaining when 'writing_53' then s.writing_53_remaining when 'writing_54' then s.writing_54_remaining end;
    if coalesce(v_available,0) <= 0 then return query select false, null::uuid, s.id, 'quota_exhausted'::text; return; end if;
    insert into public.ai_quota_reservations(user_id,subscription_id,capability,request_key)
      values(p_user_id,s.id,p_capability,p_request_key) on conflict (user_id,request_key) do nothing returning id into v_id;
    if v_id is null then
      select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key;
      return query select r.status in ('reserved','committed'), r.id, r.subscription_id, 'duplicate'::text; return;
    end if;
    update public.ai_credit_subscriptions set
      conversation_remaining=case when p_capability='conversation' then conversation_remaining-1 else conversation_remaining end,
      writing_53_remaining=case when p_capability='writing_53' then writing_53_remaining-1 else writing_53_remaining end,
      writing_54_remaining=case when p_capability='writing_54' then writing_54_remaining-1 else writing_54_remaining end where id=s.id;
    return query select true,v_id,s.id,'reserved'::text; return;
  end if;

  insert into public.ai_mini_trials(user_id,ends_at,public_chat_remaining,conversation_remaining,writing_53_remaining,writing_54_remaining)
    values(p_user_id,now()+interval '1 day',0,2,1,1) on conflict (user_id) do nothing;
  select * into t from public.ai_mini_trials where user_id=p_user_id for update;
  if t.ends_at <= now() then return query select false,null::uuid,null::uuid,'trial_expired'::text; return; end if;
  v_available := case p_capability when 'conversation' then t.conversation_remaining when 'writing_53' then t.writing_53_remaining when 'writing_54' then t.writing_54_remaining end;
  if coalesce(v_available,0) <= 0 then return query select false,null::uuid,null::uuid,'trial_exhausted'::text; return; end if;
  insert into public.ai_quota_reservations(user_id,trial_id,capability,request_key)
    values(p_user_id,t.id,p_capability,p_request_key) on conflict (user_id,request_key) do nothing returning id into v_id;
  if v_id is null then
    select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key;
    return query select r.status in ('reserved','committed'),r.id,r.subscription_id,'duplicate'::text; return;
  end if;
  update public.ai_mini_trials set
    conversation_remaining=case when p_capability='conversation' then conversation_remaining-1 else conversation_remaining end,
    writing_53_remaining=case when p_capability='writing_53' then writing_53_remaining-1 else writing_53_remaining end,
    writing_54_remaining=case when p_capability='writing_54' then writing_54_remaining-1 else writing_54_remaining end where id=t.id;
  return query select true,v_id,null::uuid,'trial_reserved'::text;
end; $$;

create or replace function public.finish_mini_quota(p_reservation_id uuid, p_commit boolean)
returns boolean language plpgsql security definer set search_path to '' as $$
declare r public.ai_quota_reservations;
begin
 select * into r from public.ai_quota_reservations where id=p_reservation_id for update;
 if r.id is null or r.status <> 'reserved' then return false; end if;
 if p_commit then update public.ai_quota_reservations set status='committed',committed_at=now() where id=r.id;
 else
  if r.daily_chat_date is not null then
   update public.ai_public_chat_daily_usage set used_count=greatest(0,used_count-1),updated_at=now()
    where user_id=r.user_id and usage_date=r.daily_chat_date;
  elsif r.subscription_id is not null then
   update public.ai_credit_subscriptions set
    conversation_remaining=case when r.capability='conversation' then conversation_remaining+1 else conversation_remaining end,
    writing_53_remaining=case when r.capability='writing_53' then writing_53_remaining+1 else writing_53_remaining end,
    writing_54_remaining=case when r.capability='writing_54' then writing_54_remaining+1 else writing_54_remaining end where id=r.subscription_id;
  elsif r.trial_id is not null then
   update public.ai_mini_trials set
    conversation_remaining=case when r.capability='conversation' then conversation_remaining+1 else conversation_remaining end,
    writing_53_remaining=case when r.capability='writing_53' then writing_53_remaining+1 else writing_53_remaining end,
    writing_54_remaining=case when r.capability='writing_54' then writing_54_remaining+1 else writing_54_remaining end where id=r.trial_id;
  end if;
  update public.ai_quota_reservations set status='released' where id=r.id;
 end if; return true;
end; $$;
revoke all on function public.reserve_mini_quota(uuid,text,text) from public, anon, authenticated;
revoke all on function public.finish_mini_quota(uuid,boolean) from public, anon, authenticated;
grant execute on function public.reserve_mini_quota(uuid,text,text) to service_role;
grant execute on function public.finish_mini_quota(uuid,boolean) to service_role;
