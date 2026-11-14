-- Who is online: signed-in pages call touch_presence() about once a minute while open. Only the server
-- (service role, admin pages) reads the table; users can only stamp their own row through the function.

create table if not exists public.user_presence (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_seen_at timestamptz not null default now()
);
create index if not exists user_presence_seen_idx on public.user_presence (last_seen_at desc);
alter table public.user_presence enable row level security;
-- no policies: nobody reads or writes it directly through the API

create or replace function public.touch_presence()
returns void
language sql
security definer
set search_path to ''
as $$
  insert into public.user_presence (user_id, last_seen_at)
  select auth.uid(), now()
  where auth.uid() is not null
  on conflict (user_id) do update set last_seen_at = excluded.last_seen_at
  where public.user_presence.last_seen_at < now() - interval '20 seconds';
$$;

revoke all on function public.touch_presence() from public, anon;
grant execute on function public.touch_presence() to authenticated;
