-- Server-validated storefront coupons. No combined checkout is enabled here.
create table if not exists public.store_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_percent smallint check (discount_percent between 1 and 100),
  discount_toman bigint check (discount_toman > 0),
  active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  max_redemptions integer,
  redemption_count integer not null default 0,
  created_at timestamptz not null default now(),
  check ((discount_percent is null) <> (discount_toman is null))
);
alter table public.store_coupons enable row level security;
revoke all on public.store_coupons from anon, authenticated;
alter table public.payment_orders add column if not exists coupon_code text;
alter table public.payment_orders add column if not exists discount_toman bigint not null default 0;
