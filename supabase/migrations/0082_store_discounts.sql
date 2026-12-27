-- Separate automatic campaigns from coupons and target catalog rows by ID.
alter table public.store_coupons add column if not exists title text not null default '';
alter table public.store_coupons add column if not exists target_product_ids uuid[] not null default '{}';
alter table public.store_coupons add column if not exists target_course_ids uuid[] not null default '{}';
alter table public.store_coupons drop constraint if exists store_coupons_scope_check;
alter table public.store_coupons add constraint store_coupons_scope_check
  check (scope in ('all','products','courses','selected','mini'));
alter table public.store_coupons add constraint store_coupons_dates_check
  check (starts_at is null or ends_at is null or ends_at > starts_at);
alter table public.store_coupons add constraint store_coupons_max_redemptions_check
  check (max_redemptions is null or max_redemptions > 0);
create index if not exists store_coupons_active_mode_idx on public.store_coupons(discount_mode,active,starts_at,ends_at);

-- A short pending reservation prevents two simultaneous purchases from exceeding a coupon's limit.
create table if not exists public.store_discount_reservations (
  payment_order_id uuid primary key references public.payment_orders(id) on delete cascade,
  discount_id uuid not null references public.store_coupons(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending','paid')),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  created_at timestamptz not null default now()
);
create index if not exists store_discount_reservations_discount_idx
  on public.store_discount_reservations(discount_id,status,expires_at);
alter table public.store_discount_reservations enable row level security;
revoke all on public.store_discount_reservations from anon, authenticated;

create or replace function public.reserve_store_discount(p_discount_id uuid, p_order_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  d public.store_coupons%rowtype;
  n bigint;
begin
  select * into d from public.store_coupons where id = p_discount_id for update;
  if not found or not d.active or (d.starts_at is not null and d.starts_at > now())
    or (d.ends_at is not null and d.ends_at <= now()) then return false; end if;
  if not exists (select 1 from public.payment_orders o where o.id = p_order_id
    and o.status = 'pending' and o.metadata->>'discount_id' = p_discount_id::text) then return false; end if;
  if d.max_redemptions is not null then
    select count(*) into n from public.store_discount_reservations r
    where r.discount_id = p_discount_id and
      (r.status = 'paid' or (r.status = 'pending' and r.expires_at > now()));
    if n >= d.max_redemptions then return false; end if;
  end if;
  insert into public.store_discount_reservations(payment_order_id, discount_id)
    values (p_order_id,p_discount_id) on conflict do nothing;
  return found;
end;
$$;
revoke all on function public.reserve_store_discount(uuid,uuid) from public, anon, authenticated;
grant execute on function public.reserve_store_discount(uuid,uuid) to service_role;

create or replace function public.finalize_store_discount(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  d uuid;
begin
  if not exists (select 1 from public.payment_orders where id=p_order_id and status='paid') then return; end if;
  update public.store_discount_reservations set status='paid'
    where payment_order_id=p_order_id and status='pending' returning discount_id into d;
  if d is not null then
    update public.store_coupons set redemption_count=redemption_count+1 where id=d;
  end if;
end;
$$;
revoke all on function public.finalize_store_discount(uuid) from public, anon, authenticated;
grant execute on function public.finalize_store_discount(uuid) to service_role;
