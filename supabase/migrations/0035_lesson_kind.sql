-- Lesson type (lesson, vocabulary, grammar, listening, …): gives each lesson card its own icon and color
-- on the Lessons timeline, the same across every course. Null keeps the unit's icon and color.
-- The keys are listed in src/lib/courses/lessonKinds.tsx (no database list, so adding a type such as "video" needs no migration).
--
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

alter table public.course_lessons add column if not exists kind text;

-- 0030 grants SELECT column by column, so the new column needs its own grant for the course outline.
grant select (kind) on public.course_lessons to anon, authenticated;
