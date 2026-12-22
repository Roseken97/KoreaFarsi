-- Private platform feedback and verified buyer reviews.
create table if not exists public.site_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text,
  reviewer_avatar_key text,
  rating int not null check (rating between 1 and 5),
  category text not null check (category in ('suggestion','praise','issue','other')),
  body text not null check (char_length(trim(body)) between 3 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists site_feedback_created_idx on public.site_feedback(created_at desc);
alter table public.site_feedback enable row level security;
revoke all on public.site_feedback from anon, authenticated;

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text,
  reviewer_avatar_key text,
  rating int not null check (rating between 1 and 5),
  body text not null check (char_length(trim(body)) between 3 and 2000),
  created_at timestamptz not null default now(),
  unique(product_id, user_id)
);
create index if not exists product_reviews_public_idx on public.product_reviews(product_id, created_at desc);
alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon, authenticated;
