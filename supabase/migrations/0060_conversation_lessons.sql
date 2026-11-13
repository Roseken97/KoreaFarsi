-- Conversation section: each Speaking topic is also a lesson conversation — a short video, the dialogue line by line
-- (who speaks, Korean, Persian), its key words and useful phrases. The existing speak_prompts stay as the lesson's
-- spoken practice. Everything is optional, so topics added before this keep working.

alter table public.speak_topics add column if not exists video_path text;   -- private "courses" bucket, signed on read
alter table public.speak_topics add column if not exists poster_url text;
alter table public.speak_topics add column if not exists speakers jsonb not null default '[]'::jsonb;  -- [{name, image_url}] for A and B
alter table public.speak_topics add column if not exists dialogue jsonb not null default '[]'::jsonb;  -- [{who: 0|1, ko, fa}]
alter table public.speak_topics add column if not exists keywords jsonb not null default '[]'::jsonb;  -- [{ko, fa}]
alter table public.speak_topics add column if not exists phrases jsonb not null default '[]'::jsonb;   -- [{ko, fa}]
