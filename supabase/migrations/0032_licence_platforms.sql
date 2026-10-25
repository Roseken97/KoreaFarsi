-- Licences by install place: mobile, desktop, or one of each.
--
-- * account_devices.platform ('mobile' | 'desktop'): decided once, when the licence is activated on a
--   device, from its user agent (device_platform()). Existing devices are backfilled the same way.
--   An iPad that asks for the desktop site reports a desktop user agent and counts as desktop.
-- * licences.platform_mode: where the licence may be installed.
--     'any'      mobile or desktop (default; limited only by max_devices)
--     'mobile'   phones/tablets only
--     'desktop'  computers only
--     'split'    one mobile and one desktop (needs two seats, so it sets max_devices to 2)
--   Going to one device (max_devices = 1) turns 'split' back into 'any'.
-- * activate_licence() enforces it and returns 'wrong_platform' (this kind of device is not allowed)
--   or 'platform_taken' (split: this kind of device already has its seat), besides the earlier codes.
-- * admin_set_platform_mode() changes the mode atomically and frees devices that no longer fit
--   (the less recently used one when a platform has two). admin_set_max_devices() and
--   admin_replace_licence() are redefined to keep the mode consistent.
--
-- Run once in Supabase Dashboard → SQL Editor, after 0031. Safe to re-run.

create or replace function public.device_platform(p_ua text)
returns text
language sql
immutable
as $$ select case when coalesce(p_ua, '') ~* '(android|iphone|ipad|ipod|mobile)' then 'mobile' else 'desktop' end $$;

alter table public.account_devices add column if not exists platform text check (platform in ('mobile', 'desktop'));
update public.account_devices set platform = public.device_platform(user_agent) where platform is null;

alter table public.licences add column if not exists platform_mode text not null default 'any' check (platform_mode in ('any', 'mobile', 'desktop', 'split'));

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
  v_platform text := public.device_platform(left(p_user_agent, 512));
  v_code text;
  v_status text;
  v_max int;
  v_mode text;
begin
  if v_user is null or coalesce(v_device, '') = '' then
    return 'no_licence';
  end if;

  select code, status, max_devices, platform_mode into v_code, v_status, v_max, v_mode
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

  if v_mode in ('mobile', 'desktop') and v_platform <> v_mode then
    return 'wrong_platform';
  end if;
  if v_mode = 'split' and exists (select 1 from public.account_devices where user_id = v_user and removed_at is null and platform = v_platform) then
    return 'platform_taken';
  end if;
  if (select count(*) from public.account_devices where user_id = v_user and removed_at is null) >= v_max then
    return 'device_taken';
  end if;

  insert into public.account_devices (user_id, device_id, user_agent, first_ip, last_ip, platform) values (v_user, v_device, v_ua, v_ip, v_ip, v_platform);
  insert into public.device_events (user_id, device_id, kind, ip, user_agent) values (v_user, v_device, 'registered', v_ip, v_ua);
  update public.licences set activated_at = coalesce(activated_at, now()) where user_id = v_user and status <> 'replaced';
  return 'ok';
end;
$$;

/** Sets one or two devices. Going to one device frees the extra one and turns 'split' back into 'any'. Returns devices freed, or -1 without a current licence. */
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

  update public.licences
  set max_devices = p_max, platform_mode = case when p_max = 1 and platform_mode = 'split' then 'any' else platform_mode end
  where user_id = p_user and status <> 'replaced';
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
 * Sets where a licence may be installed ('any' | 'mobile' | 'desktop' | 'split'). 'split' also sets two devices.
 * Devices that no longer fit are freed and signed out: the wrong platform for 'mobile'/'desktop', and for
 * 'split' all but the most recently used device of each platform. Returns devices freed, or -1 without a current licence.
 */
create or replace function public.admin_set_platform_mode(p_user uuid, p_mode text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_freed int := 0;
begin
  if p_mode not in ('any', 'mobile', 'desktop', 'split') then
    raise exception 'invalid platform mode';
  end if;

  update public.licences
  set platform_mode = p_mode, max_devices = case when p_mode = 'split' then 2 else max_devices end
  where user_id = p_user and status <> 'replaced';
  if not found then
    return -1;
  end if;

  with gone as (
    update public.account_devices d set removed_at = now()
    where d.user_id = p_user and d.removed_at is null and (
      (p_mode in ('mobile', 'desktop') and d.platform is distinct from p_mode)
      or (p_mode = 'split' and d.id <> (
        select x.id from public.account_devices x
        where x.user_id = p_user and x.removed_at is null and x.platform is not distinct from d.platform
        order by x.last_seen_at desc, x.id limit 1
      ))
    )
    returning d.device_id
  ), logged as (
    insert into public.device_events (user_id, device_id, kind) select p_user, device_id, 'removed' from gone returning 1
  )
  select count(*) into v_freed from gone;

  delete from public.account_sessions
  where user_id = p_user
    and device_id not in (select device_id from public.account_devices where user_id = p_user and removed_at is null);

  insert into public.device_events (user_id, device_id, kind) values (p_user, 'admin', 'limit_changed');
  return v_freed;
end;
$$;

/** Burns the current licence and issues a new one with the same details, now including the platform mode. */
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

  insert into public.licences (user_id, code, holder_name, status, max_devices, platform_mode, purchase_request_id, issued_by, activated_at)
  values (
    p_user, p_new_code, v_old.holder_name, 'active', v_old.max_devices, v_old.platform_mode, v_old.purchase_request_id, p_admin,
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

revoke all on function public.activate_licence(text, text, text, text) from public, anon;
grant execute on function public.activate_licence(text, text, text, text) to authenticated;

revoke all on function public.admin_set_max_devices(uuid, int) from public, anon, authenticated;
revoke all on function public.admin_set_platform_mode(uuid, text) from public, anon, authenticated;
revoke all on function public.admin_replace_licence(uuid, text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.admin_set_max_devices(uuid, int) to service_role;
grant execute on function public.admin_set_platform_mode(uuid, text) to service_role;
grant execute on function public.admin_replace_licence(uuid, text, uuid, boolean) to service_role;
