-- Keep the deployed profile schema aligned with getProfile's selected fields.
alter table public.profiles add column if not exists custom_avatar_url text;
