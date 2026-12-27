-- Permanently burn a licence without silently issuing a replacement.
alter table public.licences add column if not exists burned_at timestamptz;
alter table public.licences add column if not exists burned_by uuid references auth.users(id) on delete set null;
alter table public.licences drop constraint if exists licences_status_check;
alter table public.licences add constraint licences_status_check check (status in ('active', 'revoked', 'burned', 'replaced'));

create or replace function public.guard_burned_licence()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'replaced' and new.status <> 'replaced' then
    raise exception 'A replaced licence cannot be restored';
  end if;
  if old.status = 'burned' and new.status <> 'burned' then
    if new.status <> 'replaced' or current_setting('app.manual_licence_reissue', true) is distinct from 'on' then
      raise exception 'A burned licence cannot be restored';
    end if;
  end if;
  if old.status in ('burned', 'replaced') and new.code is distinct from old.code then
    raise exception 'A burned licence code cannot be changed';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_burned_licence on public.licences;
create trigger guard_burned_licence before update on public.licences
for each row execute function public.guard_burned_licence();

create or replace function public.admin_burn_licence(p_user uuid, p_admin uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_old public.licences%rowtype;
begin
  select * into v_old from public.licences where user_id = p_user and status <> 'replaced' for update;
  if not found then return false; end if;
  if v_old.status = 'burned' then return true; end if;
  update public.licences set status = 'burned', burned_at = now(), burned_by = p_admin where id = v_old.id;
  update public.account_devices set removed_at = now() where user_id = p_user and removed_at is null;
  delete from public.account_sessions where user_id = p_user;
  insert into public.device_events (user_id, device_id, kind) values (p_user, 'admin', 'reset');
  return true;
end;
$$;

create or replace function public.admin_reissue_burned_licence(
  p_user uuid, p_admin uuid, p_code text, p_holder text, p_max integer, p_mode text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_old public.licences%rowtype; v_new uuid;
begin
  if p_code !~ '^KF-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$'
     or char_length(trim(p_holder)) not between 1 and 120
     or p_max not in (1, 2)
     or p_mode not in ('any', 'mobile', 'desktop', 'split') then
    raise exception 'Invalid licence details';
  end if;
  select * into v_old from public.licences where user_id = p_user and status = 'burned' for update;
  if not found then return null; end if;
  perform set_config('app.manual_licence_reissue', 'on', true);
  update public.licences set status = 'replaced', replaced_at = now() where id = v_old.id;
  insert into public.licences (
    user_id, code, holder_name, status, max_devices, platform_mode,
    purchase_request_id, payment_order_id, issued_by
  ) values (
    p_user, p_code, trim(p_holder), 'active',
    case when p_mode = 'split' then 2 else p_max end, p_mode,
    v_old.purchase_request_id, v_old.payment_order_id, p_admin
  ) returning id into v_new;
  update public.licences set replaced_by = v_new where id = v_old.id;
  insert into public.device_events (user_id, device_id, kind) values (p_user, 'admin', 'licence_replaced');
  return v_new;
end;
$$;
revoke all on function public.admin_burn_licence(uuid, uuid) from public, anon, authenticated;
revoke all on function public.admin_reissue_burned_licence(uuid, uuid, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.admin_burn_licence(uuid, uuid) to service_role;
grant execute on function public.admin_reissue_burned_licence(uuid, uuid, text, text, integer, text) to service_role;
