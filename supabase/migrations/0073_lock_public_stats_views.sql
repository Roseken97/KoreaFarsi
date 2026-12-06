-- Stats are read only by trusted server-side queries. Do not expose aggregate
-- views through the public Data API and make them respect caller RLS.
do $$
declare v text;
begin
  foreach v in array array['podcast_stats','food_stats','food_channel_stats','travel_stats','travel_channel_stats','culture_stats','culture_channel_stats','life_stats','life_channel_stats','life_article_stats'] loop
    execute format('revoke select on public.%I from anon, authenticated', v);
    execute format('alter view public.%I set (security_invoker = true)', v);
  end loop;
end $$;
