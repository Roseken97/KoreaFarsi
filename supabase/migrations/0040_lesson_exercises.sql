-- Interactive exercises on lesson cards.
--
-- course_lessons.exercises holds the card's exercises in order (written in /admin/courses → Exercises; shape in
-- src/lib/practice/exercises.ts). Like the other teaching material (see 0030) it is NOT granted to the API roles:
-- the server reads it with the service role after checking the learner may open the course.
--
-- Run once in Supabase Dashboard → SQL Editor, after 0039. Safe to re-run.

alter table public.course_lessons add column if not exists exercises jsonb not null default '[]'::jsonb;
