-- Security hardening (audit 2026-11):
-- 1. The *_stats views run with their owner's rights (to count likes/saves across all users). The API roles only need
--    to read them; write grants on a view that runs as its owner would let a caller change the underlying table
--    past its row-level security. Keep SELECT, remove everything else.
do $$
declare v text;
begin
  foreach v in array array['podcast_stats','food_stats','food_channel_stats','travel_stats','travel_channel_stats','culture_stats','culture_channel_stats','life_stats','life_channel_stats','life_article_stats'] loop
    execute format('revoke insert, update, delete, truncate, references, trigger on public.%I from anon, authenticated', v);
  end loop;
end $$;

-- 2. Fixed search_path for functions that didn't set one (name resolution can't be steered by the caller).
alter function public.get_table_stats() set search_path = public, pg_temp;
alter function public.device_slots() set search_path = public, pg_temp;
alter function public.device_replacements() set search_path = public, pg_temp;
alter function public.device_platform(text) set search_path = public, pg_temp;
