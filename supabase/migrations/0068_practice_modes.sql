-- Which practice a practice card offers: {"smart": bool, "manual": bool}. Null keeps the old behaviour
-- (smart when a practice_set exists, otherwise the hand-written exercises). Set on Admin → Practice.
alter table public.course_lessons add column if not exists practice_modes jsonb;
