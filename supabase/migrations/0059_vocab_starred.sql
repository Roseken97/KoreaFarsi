-- Vocabulary review: learners can star words ("saved words") to review them on their own.
alter table public.vocab_reviews add column if not exists starred boolean not null default false;
