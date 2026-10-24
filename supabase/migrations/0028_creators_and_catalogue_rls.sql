-- Who may see unreleased items, and closing the catalogue to everyone else.
--
-- * public.creators: accounts that can see items marked Preview (Available off) in the app.
--   The first creator is added by hand (insert into public.creators (user_id) select id from
--   auth.users where email = '<your email>'); after that creators give access to others from
--   /admin/users. No policies on purpose: only the server (service role) reads or changes it.
-- * Products, courses and their units, lessons and resources used to be readable by anyone through
--   the public API ("using (true)"), so hidden and Preview rows leaked. They are now readable only
--   when Available, or by the account that owns the product (so owners keep what they bought).
--   Creators read the rest through the server (service role). korea_life_posts was already
--   restricted to Available posts.
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

create table if not exists public.creators (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.creators enable row level security;

drop policy if exists "products: public read" on public.products;
create policy "products: public read" on public.products for select
  using (
    is_available
    or exists (select 1 from public.user_library ul where ul.user_id = auth.uid() and ul.product_id = products.id)
  );

drop policy if exists "courses: public read" on public.courses;
create policy "courses: public read" on public.courses for select
  using (
    is_available
    or (product_id is not null and exists (select 1 from public.user_library ul where ul.user_id = auth.uid() and ul.product_id = courses.product_id))
  );

-- Units, lessons and resources follow their course (the sub-select is itself filtered by the policy above).
drop policy if exists "course_units: public read" on public.course_units;
create policy "course_units: public read" on public.course_units for select
  using (exists (select 1 from public.courses c where c.id = course_units.course_id));

drop policy if exists "course_lessons: public read" on public.course_lessons;
create policy "course_lessons: public read" on public.course_lessons for select
  using (exists (select 1 from public.courses c where c.id = course_lessons.course_id));

drop policy if exists "course_resources: public read" on public.course_resources;
create policy "course_resources: public read" on public.course_resources for select
  using (exists (select 1 from public.courses c where c.id = course_resources.course_id));
