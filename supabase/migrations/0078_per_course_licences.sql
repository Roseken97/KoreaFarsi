-- A paid course gets its own licence.  The product is the entitlement key;
-- keeping it on the licence makes the boundary explicit and auditable.
alter table public.licences
  add column if not exists product_id uuid references public.products (id) on delete set null;

create index if not exists licences_product_idx on public.licences (product_id);

-- The old account-wide uniqueness rule prevented a buyer from owning more
-- than one course licence.  Keep legacy rows readable, but enforce one current
-- licence per purchased product going forward.
drop index if exists public.licences_one_current_idx;
create unique index if not exists licences_one_current_per_product_idx
  on public.licences (user_id, product_id)
  where status <> 'replaced' and product_id is not null;

comment on column public.licences.product_id is
  'The products.id this licence unlocks; null is retained only for pre-0078 legacy licences.';
