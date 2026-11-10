-- The AI is used in three places only: asking questions ('ask'), a topic conversation matched to the learner's
-- level ('talk'), and the voice / sentence coach in Speaking and Shadowing ('coach'). Each has its own daily limit,
-- counted from the logged user messages, so this adds the mode to every logged message.
alter table public.chat_messages add column if not exists mode text not null default 'ask' check (mode in ('ask', 'talk', 'coach'));
create index if not exists chat_messages_mode_day_idx on public.chat_messages (mode, session_id, created_at) where role = 'user';
