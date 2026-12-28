alter table public.products add column if not exists admin_test_purchase_enabled boolean not null default false;
comment on column public.products.admin_test_purchase_enabled is 'Allow authenticated admins to make real purchases while this product remains unpublished.';
