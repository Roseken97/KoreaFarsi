-- Abuse limits (audit 2026-11).
-- 1. Purchase requests are written only by the server (prices recomputed from the catalog there). Before, the public
--    API key could insert a request directly, with any items and total.
drop policy if exists "purchase_requests: anyone can insert" on public.purchase_requests;
revoke insert on public.purchase_requests from anon, authenticated;

-- 2. Length limits the API enforces too, not only the app (direct API calls skip the app's checks).
alter table public.support_tickets add constraint support_tickets_subject_len check (char_length(subject) between 1 and 200) not valid;
alter table public.support_ticket_messages add constraint support_ticket_messages_body_len check (char_length(body) between 1 and 4000) not valid;

-- 3. Per-user write throttle for things people post: at most N rows per window. Server-side admin writes (no
--    signed-in user) are not throttled.
create or replace function public.throttle_user_inserts()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  n integer;
  lim integer := tg_argv[0]::integer;
  win interval := tg_argv[1]::interval;
begin
  if auth.uid() is null then
    return new;
  end if;
  execute format('select count(*) from public.%I where user_id = $1 and created_at > now() - $2', tg_table_name) into n using auth.uid(), win;
  if n >= lim then
    raise exception 'Too many requests, try again later' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.throttle_user_inserts() from public, anon, authenticated;

drop trigger if exists throttle_inserts on public.culture_comments;
create trigger throttle_inserts before insert on public.culture_comments for each row execute function public.throttle_user_inserts('20', '10 minutes');
drop trigger if exists throttle_inserts on public.life_comments;
create trigger throttle_inserts before insert on public.life_comments for each row execute function public.throttle_user_inserts('20', '10 minutes');
drop trigger if exists throttle_inserts on public.podcast_comments;
create trigger throttle_inserts before insert on public.podcast_comments for each row execute function public.throttle_user_inserts('20', '10 minutes');
drop trigger if exists throttle_inserts on public.travel_comments;
create trigger throttle_inserts before insert on public.travel_comments for each row execute function public.throttle_user_inserts('20', '10 minutes');
drop trigger if exists throttle_inserts on public.support_tickets;
create trigger throttle_inserts before insert on public.support_tickets for each row execute function public.throttle_user_inserts('5', '1 hour');
