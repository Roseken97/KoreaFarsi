alter table public.store_coupons
  add column if not exists discount_mode text not null default 'coupon' check (discount_mode in ('automatic','coupon')),
  add column if not exists scope text not null default 'all' check (scope in ('all','products','mini')),
  add column if not exists target_slugs text[] not null default '{}';
create index if not exists store_coupons_active_scope_idx on public.store_coupons(active, discount_mode, scope);
