-- Server-side payment records. Only the payment service (service role) may write these rows.
create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  amount_toman bigint not null check (amount_toman > 0),
  amount_rial bigint not null check (amount_rial = amount_toman * 10),
  authority text unique,
  ref_id text,
  gateway text not null default 'zarinpal' check (gateway = 'zarinpal'),
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists payment_orders_user_idx on public.payment_orders(user_id, created_at desc);
create index if not exists payment_orders_product_idx on public.payment_orders(product_id, created_at desc);
alter table public.payment_orders enable row level security;
revoke all on public.payment_orders from anon, authenticated;

-- Audit which verified payment caused the account licence to be issued.
alter table public.licences add column if not exists payment_order_id uuid references public.payment_orders(id) on delete set null;
create unique index if not exists licences_payment_order_idx on public.licences(payment_order_id) where payment_order_id is not null;
