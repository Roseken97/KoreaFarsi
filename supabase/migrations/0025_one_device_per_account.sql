-- One device per account: the latest sign-in wins.
-- Every request from a signed-in browser asks claim_device(); a session that
-- is not the account's newest one gets `false`, and the proxy signs that
-- browser out ("signed in on another device"). The newest session records the
-- browser's device id, IP and user agent here (IP is informational only:
-- mobile and home networks change it, and many people share one behind NAT).
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

create table if not exists public.account_devices (
  user_id uuid primary key references auth.users (id) on delete cascade,
  session_id uuid not null,
  device_id text not null,
  ip text,
  user_agent text,
  last_seen_at timestamptz not null default now()
);

alter table public.account_devices enable row level security;

-- Owners can see which device holds their account; writes go through claim_device() only.
drop policy if exists "account_devices: owner can read" on public.account_devices;
create policy "account_devices: owner can read" on public.account_devices for select using (auth.uid() = user_id);

create or replace function public.claim_device(p_device_id text, p_ip text, p_user_agent text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_session uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  v_latest uuid;
begin
  if v_user is null or v_session is null then
    return true;
  end if;

  select s.id into v_latest
  from auth.sessions s
  where s.user_id = v_user
  order by s.created_at desc
  limit 1;

  -- Signed in somewhere else after this session started.
  if v_latest is not null and v_latest <> v_session then
    return false;
  end if;

  insert into public.account_devices (user_id, session_id, device_id, ip, user_agent, last_seen_at)
  values (v_user, v_session, left(p_device_id, 64), left(p_ip, 64), left(p_user_agent, 512), now())
  on conflict (user_id) do update
    set session_id = excluded.session_id,
        device_id = excluded.device_id,
        ip = excluded.ip,
        user_agent = excluded.user_agent,
        last_seen_at = excluded.last_seen_at;

  return true;
end;
$$;

revoke all on function public.claim_device(text, text, text) from public, anon;
grant execute on function public.claim_device(text, text, text) to authenticated;
