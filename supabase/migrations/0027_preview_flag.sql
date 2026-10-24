-- Admin-only preview: an item with is_preview on (and is_available off) is shown to admins only,
-- so a product, course or article can be checked in the real app before it goes live.
-- is_available on = everyone; is_preview on = admins; both off = nobody (archived).
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

alter table public.products add column if not exists is_preview boolean not null default false;
alter table public.courses add column if not exists is_preview boolean not null default false;
alter table public.korea_life_posts add column if not exists is_preview boolean not null default false;
