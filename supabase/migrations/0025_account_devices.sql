-- Account licence: devices are registered to an account like licence seats.
--
-- * One device at a time: the newest sign-in on a registered device wins. An
--   older session gets 'superseded' from device_check() and the proxy signs
--   that browser out ("signed in on another device").
-- * Seats: an account has DEVICE_SLOTS registered devices (account_devices).
--   A browser that is not registered gets 'unverified' and is sent to
--   /auth/verify-device, where the owner proves email access with a one-time
--   code. Freeing a seat (replacing or removing a device) is capped at
--   DEVICE_REPLACEMENTS per 30 days; past that, the owner contacts support.
-- * Every registration, removal, device switch and supersede is written to
--   device_events, which /admin/devices reads to flag accounts that look shared.
--   An admin reset (lost phone) deletes the account's seats, so its next
--   browser registers without a code, and restarts the replacement count.
--
-- The device id is a random per-browser cookie (kf_device). IP is stored for
-- reference only: mobile networks and VPNs change it constantly.
--
-- Limits live in device_slots() / device_replacements() and are mirrored in
-- src/lib/devices/limits.ts. Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

-- An earlier draft of this migration kept one account_devices row per account
-- and a claim_device() function. Replace them if that draft was run.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'account_devices' and column_name = 'session_id') then
    drop table public.account_devices;
  end if;
end $$;
drop function if exists public.claim_device(text, text, text);

create or replace function public.device_slots() returns int language sql immutable as $$ select 2 $$;
create or replace function public.device_replacements() returns int language sql immutable as $$ select 2 $$;

-- Registered devices ("seats"). removed_at set = seat freed.
create table if not exists public.account_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null,
  user_agent text,
  first_ip text,
  last_ip text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  removed_at timestamptz
);
create unique index if not exists account_devices_active_idx on public.account_devices (user_id, device_id) where removed_at is null;

alter table public.account_devices enable row level security;
-- Owners list their devices on /account/devices; writes go through the functions below only.
drop policy if exists "account_devices: owner can read" on public.account_devices;
create policy "account_devices: owner can read" on public.account_devices for select using (auth.uid() = user_id);

-- The device currently holding the account (one row per account).
create table if not exists public.account_sessions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  session_id uuid not null,
  device_id text not null,
  updated_at timestamptz not null default now()
);
alter table public.account_sessions enable row level security;

-- History for the admin report. No policies: only the service role reads it.
create table if not exists public.device_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null,
  kind text not null check (kind in ('registered', 'removed', 'switch', 'superseded', 'reset')),
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists device_events_user_idx on public.device_events (user_id, created_at desc);
create index if not exists device_events_recent_idx on public.device_events (created_at desc);
alter table public.device_events enable row level security;

/** Seats freed in the last 30 days (replacements and removals both count), since the last admin reset. */
create or replace function public.device_replacements_used(p_user uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.device_events
  where user_id = p_user and kind = 'removed' and created_at > now() - interval '30 days'
    and created_at > coalesce((select max(r.created_at) from public.device_events r where r.user_id = p_user and r.kind = 'reset'), '-infinity');
$$;
revoke all on function public.device_replacements_used(uuid) from public, anon, authenticated;

/**
 * Called by the proxy for signed-in requests. Returns
 *   'ok'          this browser is the account's current, registered device
 *   'superseded'  a registered device signed in after this one: sign this browser out
 *   'unverified'  this browser is not a registered device: verify it first
 * An account with no device history registers its first browser automatically,
 * so existing members are not asked for a code on the day this ships.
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
  v_mine timestamptz;
  v_current uuid;
  v_current_created timestamptz;
  v_previous text;
begin
  if v_user is null or v_session is null or coalesce(v_device, '') = '' then
    return 'ok';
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
    if exists (select 1 from public.account_devices where user_id = v_user) then
      return 'unverified';
    end if;
    insert into public.account_devices (user_id, device_id, user_agent, first_ip, last_ip) values (v_user, v_device, v_ua, v_ip, v_ip);
    insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'registered', v_ip, v_ua);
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
 * Registers this browser after the owner entered an emailed one-time code.
 * Returns 'ok' | 'need_code' (no code entered in the last 15 minutes) |
 * 'slots_full' (pass p_replace: the seat to free) | 'limit_reached'.
 */
create or replace function public.register_device(p_device_id text, p_ip text, p_user_agent text, p_replace uuid default null)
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
  v_freed text;
begin
  if v_user is null or coalesce(v_device, '') = '' then
    return 'need_code';
  end if;

  -- The code proves email access: Supabase records it in the JWT's amr claim.
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) e
    where jsonb_typeof(e) = 'object'
      and e ->> 'method' in ('otp', 'magiclink')
      and (e ->> 'timestamp')::bigint > extract(epoch from now())::bigint - 900
  ) then
    return 'need_code';
  end if;

  if exists (select 1 from public.account_devices where user_id = v_user and device_id = v_device and removed_at is null) then
    return 'ok';
  end if;

  if (select count(*) from public.account_devices where user_id = v_user and removed_at is null) >= public.device_slots() then
    if p_replace is null then
      return 'slots_full';
    end if;
    if public.device_replacements_used(v_user) >= public.device_replacements() then
      return 'limit_reached';
    end if;
    update public.account_devices set removed_at = now()
    where id = p_replace and user_id = v_user and removed_at is null
    returning device_id into v_freed;
    if v_freed is null then
      return 'slots_full';
    end if;
    insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_freed, 'removed', v_ip, v_ua);
  end if;

  insert into public.account_devices (user_id, device_id, user_agent, first_ip, last_ip) values (v_user, v_device, v_ua, v_ip, v_ip);
  insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'registered', v_ip, v_ua);
  return 'ok';
end;
$$;

/** Frees a seat from /account/devices. Returns 'ok' | 'current' (this browser) | 'limit_reached' | 'not_found'. */
create or replace function public.remove_device(p_id uuid, p_current_device_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_device text;
begin
  select device_id into v_device from public.account_devices where id = p_id and user_id = v_user and removed_at is null;
  if v_device is null then
    return 'not_found';
  end if;
  if v_device = p_current_device_id then
    return 'current';
  end if;
  if public.device_replacements_used(v_user) >= public.device_replacements() then
    return 'limit_reached';
  end if;
  update public.account_devices set removed_at = now() where id = p_id;
  insert into public.device_events (user_id, device_id, kind) values (v_user, v_device, 'removed');
  return 'ok';
end;
$$;

/** Seats freed in the last 30 days for the signed-in user (shown on /account/devices). */
create or replace function public.my_device_replacements_used()
returns int
language sql
stable
security definer
set search_path = ''
as $$ select public.device_replacements_used(auth.uid()); $$;

revoke all on function public.device_check(text, text, text) from public, anon;
revoke all on function public.register_device(text, text, text, uuid) from public, anon;
revoke all on function public.remove_device(uuid, text) from public, anon;
revoke all on function public.my_device_replacements_used() from public, anon;
grant execute on function public.device_check(text, text, text) to authenticated;
grant execute on function public.register_device(text, text, text, uuid) to authenticated;
grant execute on function public.remove_device(uuid, text) to authenticated;
grant execute on function public.my_device_replacements_used() to authenticated;
