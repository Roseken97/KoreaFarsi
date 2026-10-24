-- Lesson parts: a lesson's content is a list of parts the teacher defines, each with a title and one
-- uploaded file (video, audio, PDF or image): [{ "id": "...", "title": "...", "file_path": "course-slug/...." }].
-- A lesson with parts shows them as the learner's path; a lesson without parts keeps using the older
-- fixed content (video, slides, script, vocabulary, notes).
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

alter table public.course_lessons add column if not exists parts jsonb not null default '[]'::jsonb;
