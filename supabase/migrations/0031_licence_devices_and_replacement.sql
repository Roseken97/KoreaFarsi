-- Licences: one or two devices, and replacing a licence.
--
-- * licences.max_devices (1 or 2, default 2): how many devices the licence may be active on at the
--   same time. Admins switch it per licence from /admin/users/[id]. Every licence that already
--   exists becomes a two-device licence (the column default).
-- * Sessions are tracked per device now (account_sessions is keyed by user + device). Before, one
--   row per account meant a newer sign-in kicked every other device out; with two devices each
--   device keeps its own session, and a newer sign-in only replaces an older one on the SAME device.
--   The 'switch' event is no longer written: with two devices in use it would fire on every request.
-- * Replacing a licence burns the old one and carries its details over to a new one:
--   status 'replaced' (kept as history, never readable by its owner, its code no longer activates
--   anything), a new row with a new code, the same holder, device limit, purchase link and
--   activation date, and optionally the same registered devices so the owner keeps working.
--   One current licence per account is enforced by a partial unique index.
-- * Service-role-only functions do the multi-step changes atomically:
--   admin_set_max_devices, admin_replace_licence, admin_remove_device.
--
-- Run once in Supabase Dashboard → SQL Editor, after 0026. Safe to re-run.

alter table public.licences add column if not exists max_devices smallint not null default 2;
alter table public.licences drop constraint if exists licences_max_devices_check;
alter table public.licences add constraint licences_max_devices_check check (max_devices in (1, 2));
alter table public.licences add column if not exists replaced_at timestamptz;
alter table public.licences add column if not exists replaced_by uuid references public.licences (id) on delete set null;

alter table public.licences drop constraint if exists licences_status_check;
alter table public.licences add constraint licences_status_check check (status in ('active', 'revoked', 'replaced'));

-- One current (active or revoked) licence per account; replaced ones stay as history.
alter table public.licences drop constraint if exists licences_user_id_key;
create unique index if not exists licences_one_current_idx on public.licences (user_id) where status <> 'replaced';

-- A burned licence (and its code) is not shown to its owner any more.
drop policy if exists "licences: owner can read" on public.licences;
create policy "licences: owner can read" on public.licences for select using (auth.uid() = user_id and status <> 'replaced');

alter table public.device_events drop constraint if exists device_events_kind_check;
alter table public.device_events add constraint device_events_kind_check
  check (kind in ('registered', 'removed', 'switch', 'superseded', 'reset', 'activation_failed', 'licence_replaced', 'limit_changed'));

-- One session per account AND device.
alter table public.account_sessions drop constraint if exists account_sessions_pkey;
alter table public.account_sessions add primary key (user_id, device_id);

/**
 * Called by the proxy for signed-in requests. Returns
 *   'ok'          no licence, or this browser is one of the devices the licence is active on
 *   'superseded'  a newer session on this same device: sign this browser out
 *   'unverified'  licensed account on an unregistered browser, or a revoked licence: go to /auth/verify-device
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
begin
  if v_user is null or v_session is null or coalesce(v_device, '') = '' then
    return 'ok';
  end if;

  select status into v_status from public.licences where user_id = v_user and status <> 'replaced';
  if v_status is null then
    return 'ok';
  end if;
  if v_status <> 'active' then
    return 'unverified';
  end if;

  -- Superseded only by a newer session on this device that itself passed this check, so a
  -- password typed on an unregistered browser cannot sign the owner out.
  select s.created_at into v_mine from auth.sessions s where s.id = v_session;
  select a.session_id, s.created_at into v_current, v_current_created
  from public.account_sessions a left join auth.sessions s on s.id = a.session_id
  where a.user_id = v_user and a.device_id = v_device;
  if v_current is not null and v_current <> v_session and v_current_created > v_mine then
    insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'superseded', v_ip, v_ua);
    return 'superseded';
  end if;

  if not exists (select 1 from public.account_devices where user_id = v_user and device_id = v_device and removed_at is null) then
    return 'unverified';
  end if;

  update public.account_devices set last_seen_at = now(), last_ip = v_ip, user_agent = v_ua
  where user_id = v_user and device_id = v_device and removed_at is null;

  insert into public.account_sessions (user_id, session_id, device_id, updated_at)
  values (v_user, v_session, v_device, now())
  on conflict (user_id, device_id) do update set session_id = excluded.session_id, updated_at = excluded.updated_at;

  return 'ok';
end;
$$;

/**
 * Activates the signed-in user's licence on this browser.
 * Returns 'ok' | 'no_licence' | 'revoked' | 'invalid_code' | 'device_taken' (every device slot of the licence is used).
 * The code is compared without dashes, spaces or case; a replaced licence's code is invalid.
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
  v_max int;
begin
  if v_user is null or coalesce(v_device, '') = '' then
    return 'no_licence';
  end if;

  select code, status, max_devices into v_code, v_status, v_max
  from public.licences where user_id = v_user and status <> 'replaced' for update;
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
  if (select count(*) from public.account_devices where user_id = v_user and removed_at is null) >= v_max then
    return 'device_taken';
  end if;

  insert into public.account_devices (user_id, device_id, user_agent, first_ip, last_ip) values (v_user, v_device, v_ua, v_ip, v_ip);
  insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'registered', v_ip, v_ua);
  update public.licences set activated_at = coalesce(activated_at, now()) where user_id = v_user and status <> 'replaced';
  return 'ok';
end;
$$;

/**
 * Sets how many devices a licence may use (1 or 2). Going down to 1 keeps the device used most
 * recently and frees the others. Returns the number of devices freed, or -1 when the account
 * has no current licence.
 */
create or replace function public.admin_set_max_devices(p_user uuid, p_max int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_keep uuid;
  v_freed int := 0;
begin
  if p_max not in (1, 2) then
    raise exception 'max_devices must be 1 or 2';
  end if;

  update public.licences set max_devices = p_max where user_id = p_user and status <> 'replaced';
  if not found then
    return -1;
  end if;

  if p_max = 1 then
    select id into v_keep from public.account_devices
    where user_id = p_user and removed_at is null order by last_seen_at desc limit 1;

    with gone as (
      update public.account_devices set removed_at = now()
      where user_id = p_user and removed_at is null and id <> v_keep
      returning device_id
    ), logged as (
      insert into public.device_events (user_id, device_id, kind) select p_user, device_id, 'removed' from gone returning 1
    )
    select count(*) into v_freed from gone;

    delete from public.account_sessions
    where user_id = p_user
      and device_id not in (select device_id from public.account_devices where user_id = p_user and removed_at is null);
  end if;

  insert into public.device_events (user_id, device_id, kind) values (p_user, 'admin', 'limit_changed');
  return v_freed;
end;
$$;

/**
 * Burns the account's current licence and issues a new one in its place, atomically.
 * Carried over: holder name, device limit, purchase link and activation date. With
 * p_keep_devices the registered devices (and their sessions) stay, so the owner keeps working
 * and only the code changes; without it every device is freed and activates again with the
 * new code. A revoked licence is replaced by an active one. Returns the new licence id, or
 * null when the account has no current licence. A code collision raises unique_violation:
 * the caller retries with another code.
 */
create or replace function public.admin_replace_licence(p_user uuid, p_new_code text, p_admin uuid, p_keep_devices boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.licences%rowtype;
  v_new uuid;
begin
  select * into v_old from public.licences where user_id = p_user and status <> 'replaced' for update;
  if not found then
    return null;
  end if;

  update public.licences set status = 'replaced', replaced_at = now() where id = v_old.id;

  insert into public.licences (user_id, code, holder_name, status, max_devices, purchase_request_id, issued_by, activated_at)
  values (
    p_user, p_new_code, v_old.holder_name, 'active', v_old.max_devices, v_old.purchase_request_id, p_admin,
    case when p_keep_devices then v_old.activated_at else null end
  )
  returning id into v_new;

  update public.licences set replaced_by = v_new where id = v_old.id;

  if not p_keep_devices then
    update public.account_devices set removed_at = now() where user_id = p_user and removed_at is null;
    delete from public.account_sessions where user_id = p_user;
    insert into public.device_events (user_id, device_id, kind) values (p_user, 'admin', 'reset');
  end if;
  insert into public.device_events (user_id, device_id, kind) values (p_user, 'admin', 'licence_replaced');

  return v_new;
end;
$$;

/** Frees one registered device (by its account_devices row) and signs it out. Returns false when it isn't an active device of that account. */
create or replace function public.admin_remove_device(p_user uuid, p_device_row uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device text;
begin
  update public.account_devices set removed_at = now()
  where id = p_device_row and user_id = p_user and removed_at is null
  returning device_id into v_device;
  if v_device is null then
    return false;
  end if;
  delete from public.account_sessions where user_id = p_user and device_id = v_device;
  insert into public.device_events (user_id, device_id, kind) values (p_user, v_device, 'removed');
  return true;
end;
$$;

revoke all on function public.device_check(text, text, text) from public, anon;
revoke all on function public.activate_licence(text, text, text, text) from public, anon;
grant execute on function public.device_check(text, text, text) to authenticated;
grant execute on function public.activate_licence(text, text, text, text) to authenticated;

revoke all on function public.admin_set_max_devices(uuid, int) from public, anon, authenticated;
revoke all on function public.admin_replace_licence(uuid, text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.admin_remove_device(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_set_max_devices(uuid, int) to service_role;
grant execute on function public.admin_replace_licence(uuid, text, uuid, boolean) to service_role;
grant execute on function public.admin_remove_device(uuid, uuid) to service_role;
