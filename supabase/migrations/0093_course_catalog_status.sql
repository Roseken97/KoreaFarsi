create or replace function public.set_course_catalog_status(
  p_course_id uuid, p_status text, p_featured boolean
) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_product_id uuid;
  v_price integer;
begin
  if p_status not in ('available','preview','coming_soon','hidden') then
    raise exception 'invalid_course_status';
  end if;
  select product_id into v_product_id from public.courses where id = p_course_id for update;
  if not found or v_product_id is null then raise exception 'course_product_missing'; end if;
  select price into v_price from public.products where id = v_product_id and category = 'course' for update;
  if not found then raise exception 'course_product_invalid'; end if;
  if p_status = 'available' and v_price <= 0 then raise exception 'course_price_required'; end if;
  update public.courses set
    is_available = p_status in ('available','coming_soon'),
    is_preview = p_status = 'preview'
  where id = p_course_id;
  update public.products set
    is_available = p_status = 'available',
    is_preview = p_status = 'preview',
    is_coming_soon = p_status = 'coming_soon',
    is_featured = p_featured
  where id = v_product_id;
end $$;
revoke all on function public.set_course_catalog_status(uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.set_course_catalog_status(uuid,text,boolean) to service_role;
