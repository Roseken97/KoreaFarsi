-- A lesson's length in seconds: measured from its media when saved (migration 0037), otherwise its stored minutes.
-- Course totals add these up, so the course, its card and the planner all read this one public column.
-- Existing lessons start from their stored minutes until they are saved again.
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

alter table public.course_lessons add column if not exists duration_seconds numeric;
update public.course_lessons set duration_seconds = duration_minutes * 60 where duration_seconds is null;
grant select (duration_seconds) on public.course_lessons to anon, authenticated;
