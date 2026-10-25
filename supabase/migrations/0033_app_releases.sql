-- App updates ("releases") that admins publish from /admin/updates.
--
-- A release is a note about a new version: a version label, a title and notes in Persian and English, and
-- whether it is mandatory. The app shows the newest published release once to every user who started using
-- the app before it was published ("Update" reloads the app onto the latest deployment); mandatory releases
-- can't be postponed. Published releases are readable by everyone (the What's new page); drafts and all
-- writes go through the server (service role).
--
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

create table if not exists public.app_releases (
  id uuid primary key default gen_random_uuid(),
  version text not null check (char_length(version) between 1 and 40),
  title text not null check (char_length(title) between 1 and 160),
  title_en text,
  notes text not null default '',
  notes_en text,
  mandatory boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists app_releases_published_idx on public.app_releases (published_at desc) where is_published;

alter table public.app_releases enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'app_releases' and policyname = 'app_releases: published are public') then
    create policy "app_releases: published are public" on public.app_releases for select using (is_published);
  end if;
end $$;
