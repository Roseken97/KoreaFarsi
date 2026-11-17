-- Sections of the app the admin can lock for learners (admins still get in). Only the server reads or writes it.
create table if not exists public.app_locks (
  key text primary key,
  locked boolean not null default false,
  message text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.app_locks enable row level security;
-- no policies: nobody reads or writes it through the API
