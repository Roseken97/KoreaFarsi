alter table public.products add column if not exists admin_test_buyer_id uuid null;
comment on column public.products.admin_test_buyer_id is 'Admin who enabled a private real purchase test for this unpublished product.';
