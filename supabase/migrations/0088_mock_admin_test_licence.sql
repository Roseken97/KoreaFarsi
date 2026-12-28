create or replace function public.simulate_admin_product_fulfillment(p_user_id uuid, p_product_id uuid)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_product public.products%rowtype;
  v_receipt_id uuid;
  v_licence public.licences%rowtype;
  v_holder text;
  v_code text;
  v_new_library_id uuid;
  v_outcome text := 'none';
  v_access boolean := false;
  v_attempt integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_user_id::text));
  select * into v_product from public.products where id = p_product_id;
  if not found then raise exception 'product_not_found'; end if;
  insert into public.user_library(user_id, product_id, source, granted_by)
  values (p_user_id, p_product_id, 'manual', p_user_id)
  on conflict (user_id, product_id) do nothing returning id into v_new_library_id;
  v_access := v_new_library_id is not null;
  select * into v_licence from public.licences
  where user_id = p_user_id and status <> 'replaced' order by issued_at desc limit 1;
  if found then
    v_code := v_licence.code;
    v_outcome := case when v_licence.status = 'active' then 'existing' else 'preview' end;
    if v_outcome = 'preview' then
      v_code := 'TEST-KF-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4)
        || '-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4)
        || '-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4);
    end if;
  else
    select coalesce(nullif(left(trim(p.name), 120), ''), nullif(left(trim(u.email), 120), ''), 'KoreaFarsi user')
      into v_holder from auth.users u left join public.profiles p on p.id = u.id where u.id = p_user_id;
    for v_attempt in 1..4 loop
      v_code := 'KF-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4)
        || '-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4)
        || '-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4);
      begin
        insert into public.licences(user_id, code, holder_name, status, max_devices, platform_mode, issued_by)
        values (p_user_id, v_code, coalesce(v_holder, 'KoreaFarsi user'), 'active', 2, 'any', p_user_id);
        v_outcome := 'issued';
        exit;
      exception when unique_violation then
        if v_attempt = 4 then raise; end if;
      end;
    end loop;
  end if;
  insert into public.admin_test_receipts(user_id, product_id, title, category, amount_toman, licence_code, licence_outcome, access_granted)
  values (p_user_id, p_product_id, v_product.title, v_product.category, v_product.price, v_code, v_outcome, v_access)
  returning id into v_receipt_id;
  return v_receipt_id;
end $$;
revoke all on function public.simulate_admin_product_fulfillment(uuid, uuid) from public, anon, authenticated;
grant execute on function public.simulate_admin_product_fulfillment(uuid, uuid) to service_role;

update public.admin_test_receipts
set licence_outcome = 'preview',
    licence_code = 'TEST-KF-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4)
      || '-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4)
      || '-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 4)
where licence_outcome = 'blocked';
