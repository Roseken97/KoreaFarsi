-- One-time Mini trial, started on the user's first AI request.
-- Quotas are frozen per trial and are independent from paid subscriptions.
alter table public.ai_quota_reservations
  alter column subscription_id drop not null,
  add column if not exists trial_id uuid;

create table if not exists public.ai_mini_trials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  public_chat_remaining integer not null,
  conversation_remaining integer not null,
  writing_53_remaining integer not null,
  writing_54_remaining integer not null,
  created_at timestamptz not null default now(),
  check (public_chat_remaining >= 0 and conversation_remaining >= 0 and writing_53_remaining >= 0 and writing_54_remaining >= 0)
);
alter table public.ai_quota_reservations
  add constraint ai_quota_reservations_trial_fk foreign key (trial_id) references public.ai_mini_trials(id) on delete cascade;
create index if not exists ai_mini_trials_end_idx on public.ai_mini_trials(ends_at);
alter table public.ai_mini_trials enable row level security;
revoke all on public.ai_mini_trials from public, anon, authenticated;

create or replace function public.reserve_mini_quota(p_user_id uuid, p_capability text, p_request_key text)
returns table(ok boolean, reservation_id uuid, subscription_id uuid, reason text)
language plpgsql security definer set search_path to '' as $$
declare
  s public.ai_credit_subscriptions;
  t public.ai_mini_trials;
  r public.ai_quota_reservations;
  v_id uuid;
  v_available integer;
begin
  if p_capability not in ('public_chat','conversation','writing_53','writing_54') then
    return query select false, null::uuid, null::uuid, 'invalid_capability'::text; return;
  end if;
  select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key for update;
  if r.id is not null then return query select r.status in ('reserved','committed'), r.id, r.subscription_id, 'duplicate'::text; return; end if;

  select * into s from public.ai_credit_subscriptions
   where user_id=p_user_id and status='active' and starts_at <= now() and ends_at > now()
   order by ends_at asc limit 1 for update;
  if s.id is not null then
    v_available := case p_capability when 'public_chat' then s.public_chat_remaining when 'conversation' then s.conversation_remaining when 'writing_53' then s.writing_53_remaining when 'writing_54' then s.writing_54_remaining end;
    if coalesce(v_available,0) <= 0 then return query select false, null::uuid, s.id, 'quota_exhausted'::text; return; end if;
    insert into public.ai_quota_reservations(user_id,subscription_id,capability,request_key)
      values(p_user_id,s.id,p_capability,p_request_key) on conflict (user_id,request_key) do nothing returning id into v_id;
    if v_id is null then
      select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key;
      return query select r.status in ('reserved','committed'), r.id, r.subscription_id, 'duplicate'::text; return;
    end if;
    update public.ai_credit_subscriptions set
      public_chat_remaining=case when p_capability='public_chat' then public_chat_remaining-1 else public_chat_remaining end,
      conversation_remaining=case when p_capability='conversation' then conversation_remaining-1 else conversation_remaining end,
      writing_53_remaining=case when p_capability='writing_53' then writing_53_remaining-1 else writing_53_remaining end,
      writing_54_remaining=case when p_capability='writing_54' then writing_54_remaining-1 else writing_54_remaining end where id=s.id;
    return query select true,v_id,s.id,'reserved'::text; return;
  end if;

  -- First-use trial: one day, 10 public chat replies, 2 conversation replies,
  -- and one correction for each TOPIK writing question.
  insert into public.ai_mini_trials(user_id,ends_at,public_chat_remaining,conversation_remaining,writing_53_remaining,writing_54_remaining)
    values(p_user_id,now()+interval '1 day',10,2,1,1) on conflict (user_id) do nothing;
  select * into t from public.ai_mini_trials where user_id=p_user_id for update;
  if t.ends_at <= now() then return query select false,null::uuid,null::uuid,'trial_expired'::text; return; end if;
  v_available := case p_capability when 'public_chat' then t.public_chat_remaining when 'conversation' then t.conversation_remaining when 'writing_53' then t.writing_53_remaining when 'writing_54' then t.writing_54_remaining end;
  if coalesce(v_available,0) <= 0 then return query select false,null::uuid,null::uuid,'trial_exhausted'::text; return; end if;
  insert into public.ai_quota_reservations(user_id,trial_id,capability,request_key)
    values(p_user_id,t.id,p_capability,p_request_key) on conflict (user_id,request_key) do nothing returning id into v_id;
  if v_id is null then
    select * into r from public.ai_quota_reservations where user_id=p_user_id and request_key=p_request_key;
    return query select r.status in ('reserved','committed'), r.id, r.subscription_id, 'duplicate'::text; return;
  end if;
  update public.ai_mini_trials set
    public_chat_remaining=case when p_capability='public_chat' then public_chat_remaining-1 else public_chat_remaining end,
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
  if r.subscription_id is not null then
   update public.ai_credit_subscriptions set
    public_chat_remaining=case when r.capability='public_chat' then public_chat_remaining+1 else public_chat_remaining end,
    conversation_remaining=case when r.capability='conversation' then conversation_remaining+1 else conversation_remaining end,
    writing_53_remaining=case when r.capability='writing_53' then writing_53_remaining+1 else writing_53_remaining end,
    writing_54_remaining=case when r.capability='writing_54' then writing_54_remaining+1 else writing_54_remaining end where id=r.subscription_id;
  elsif r.trial_id is not null then
   update public.ai_mini_trials set
    public_chat_remaining=case when r.capability='public_chat' then public_chat_remaining+1 else public_chat_remaining end,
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

revoke all on table public.ai_mini_trials from anon, authenticated;
