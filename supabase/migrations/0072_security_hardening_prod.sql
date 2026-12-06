-- Production hardening:
-- Anonymous visitors may read public content, but may not call SECURITY DEFINER
-- functions that mutate counters. Signed-in app clients retain the existing RPC.
revoke execute on function public.food_add_view(uuid) from anon;
revoke execute on function public.travel_add_view(uuid) from anon;
revoke execute on function public.culture_add_view(uuid) from anon;
revoke execute on function public.life_add_view(uuid) from anon;
revoke execute on function public.life_article_add_view(uuid) from anon;

-- These operations are account/device operations and must never be anonymous.
revoke execute on function public.activate_licence(text, text, text, text) from anon;
revoke execute on function public.device_check(text, text, text) from anon;
revoke execute on function public.touch_presence() from anon;
