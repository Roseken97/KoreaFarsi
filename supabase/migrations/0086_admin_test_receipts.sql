create table if not exists public.admin_test_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  title text not null,
  category text not null,
  amount_toman integer not null check (amount_toman >= 0),
  created_at timestamptz not null default now()
);
create index if not exists admin_test_receipts_user_created_idx on public.admin_test_receipts(user_id, created_at desc);
alter table public.admin_test_receipts enable row level security;
revoke all on public.admin_test_receipts from anon, authenticated;
