-- Personal licences: issued when a payment is confirmed, activated on one device.
--
-- * A licence belongs to one account and carries the buyer's name and a code
--   (KF-XXXX-XXXX-XXXX). It is issued from /admin/orders when an admin grants a
--   paid purchase request, or by hand from /admin/devices.
-- * An account with an active licence works only on the device it was
--   activated on. Any other browser gets 'unverified' from device_check() and
--   is sent to /auth/verify-device, where the owner enters the licence code.
--   If the licence is already active on another device, only support can move
--   it: an admin reset (/admin/devices) frees the seat and the next device
--   activates with the code again.
-- * An account without a licence (signed up, not paid yet) is not gated.
-- * A revoked licence blocks every device until an admin restores it.
--
-- Replaces the email-code device seats of 0025: one seat instead of two, no
-- self-service device changes, and register_device() / remove_device() are dropped.
-- Run once in Supabase Dashboard → SQL Editor, after 0025. Safe to re-run.

create or replace function public.device_slots() returns int language sql immutable as $$ select 1 $$;
create or replace function public.device_replacements() returns int language sql immutable as $$ select 0 $$;

create table if not exists public.licences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^KF-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$'),
  holder_name text not null check (char_length(holder_name) between 1 and 120),
  status text not null default 'active' check (status in ('active', 'revoked')),
  purchase_request_id uuid references public.purchase_requests (id) on delete set null,
  issued_by uuid references auth.users (id) on delete set null,
  issued_at timestamptz not null default now(),
  activated_at timestamptz
);

alter table public.licences enable row level security;
-- The owner sees their licence on /account/devices; issuing and support changes use the service role.
drop policy if exists "licences: owner can read" on public.licences;
create policy "licences: owner can read" on public.licences for select using (auth.uid() = user_id);

alter table public.device_events drop constraint if exists device_events_kind_check;
alter table public.device_events add constraint device_events_kind_check
  check (kind in ('registered', 'removed', 'switch', 'superseded', 'reset', 'activation_failed'));

drop function if exists public.register_device(text, text, text, uuid);
drop function if exists public.remove_device(uuid, text);
drop function if exists public.my_device_replacements_used();

/**
 * Called by the proxy for signed-in requests. Returns
 *   'ok'          no licence, or this browser is the device the licence is active on
 *   'superseded'  a newer session on the licensed device: sign this browser out
 *   'unverified'  licensed account on another browser, or a revoked licence: go to /auth/verify-device
 */
create or replace function public.device_check(p_device_id text, p_ip text, p_user_agent text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_session uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  v_device text := left(p_device_id, 64);
  v_ip text := left(p_ip, 64);
  v_ua text := left(p_user_agent, 512);
  v_status text;
  v_mine timestamptz;
  v_current uuid;
  v_current_created timestamptz;
  v_previous text;
begin
  if v_user is null or v_session is null or coalesce(v_device, '') = '' then
    return 'ok';
  end if;

  select status into v_status from public.licences where user_id = v_user;
  if v_status is null then
    return 'ok';
  end if;
  if v_status <> 'active' then
    return 'unverified';
  end if;

  -- Superseded only by a newer session that itself passed this check, so a
  -- password typed on an unregistered browser cannot sign the owner out.
  select s.created_at into v_mine from auth.sessions s where s.id = v_session;
  select a.session_id, s.created_at into v_current, v_current_created
  from public.account_sessions a left join auth.sessions s on s.id = a.session_id
  where a.user_id = v_user;
  if v_current is not null and v_current <> v_session and v_current_created > v_mine then
    insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'superseded', v_ip, v_ua);
    return 'superseded';
  end if;

  if not exists (select 1 from public.account_devices where user_id = v_user and device_id = v_device and removed_at is null) then
    return 'unverified';
  end if;

  update public.account_devices set last_seen_at = now(), last_ip = v_ip, user_agent = v_ua
  where user_id = v_user and device_id = v_device and removed_at is null;

  select device_id into v_previous from public.account_sessions where user_id = v_user;
  if v_previous is not null and v_previous <> v_device then
    insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'switch', v_ip, v_ua);
  end if;
  insert into public.account_sessions (user_id, session_id, device_id, updated_at)
  values (v_user, v_session, v_device, now())
  on conflict (user_id) do update set session_id = excluded.session_id, device_id = excluded.device_id, updated_at = excluded.updated_at;

  return 'ok';
end;
$$;

/**
 * Activates the signed-in user's licence on this browser.
 * Returns 'ok' | 'no_licence' | 'revoked' | 'invalid_code' | 'device_taken' (active on another device: support resets it).
 * The code is compared without dashes, spaces or case.
 */
create or replace function public.activate_licence(p_code text, p_device_id text, p_ip text, p_user_agent text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_device text := left(p_device_id, 64);
  v_ip text := left(p_ip, 64);
  v_ua text := left(p_user_agent, 512);
  v_code text;
  v_status text;
begin
  if v_user is null or coalesce(v_device, '') = '' then
    return 'no_licence';
  end if;

  select code, status into v_code, v_status from public.licences where user_id = v_user for update;
  if v_code is null then
    return 'no_licence';
  end if;
  if v_status <> 'active' then
    return 'revoked';
  end if;
  if upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) <> replace(v_code, '-', '') then
    insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'activation_failed', v_ip, v_ua);
    return 'invalid_code';
  end if;

  if exists (select 1 from public.account_devices where user_id = v_user and device_id = v_device and removed_at is null) then
    return 'ok';
  end if;
  if (select count(*) from public.account_devices where user_id = v_user and removed_at is null) >= public.device_slots() then
    return 'device_taken';
  end if;

  insert into public.account_devices (user_id, device_id, user_agent, first_ip, last_ip) values (v_user, v_device, v_ua, v_ip, v_ip);
  insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'registered', v_ip, v_ua);
  update public.licences set activated_at = now() where user_id = v_user;
  return 'ok';
end;
$$;

/** Admin lookup for issuing a licence by email from /admin/devices. Service role only. */
create or replace function public.user_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$ select id from auth.users where lower(email) = lower(trim(p_email)) limit 1; $$;

revoke all on function public.device_check(text, text, text) from public, anon;
revoke all on function public.activate_licence(text, text, text, text) from public, anon;
revoke all on function public.user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.device_check(text, text, text) to authenticated;
grant execute on function public.activate_licence(text, text, text, text) to authenticated;
grant execute on function public.user_id_by_email(text) to service_role;
