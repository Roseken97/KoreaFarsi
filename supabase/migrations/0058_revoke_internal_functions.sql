-- Internal functions that only run as triggers / setup must not be callable through the API (/rest/v1/rpc/...).
-- Triggers keep working: Postgres checks EXECUTE on a trigger function when the trigger is created, not when it fires.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
