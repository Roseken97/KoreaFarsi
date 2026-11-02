-- Lesson length from its media: the single older video's length, measured in the browser at upload.
-- Parts store their own duration_seconds inside the parts jsonb (migration 0029), so only this column is new.
-- The lesson's duration_minutes is then calculated from the measured lengths when the lesson is saved.
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

alter table public.course_lessons add column if not exists video_duration_seconds numeric;
