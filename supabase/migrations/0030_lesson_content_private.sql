-- Paid lesson content is no longer readable through the public API.
--
-- course_lessons used to be readable by anyone (anon key) for every Available course, including the
-- columns that hold the actual teaching material: video_path, slides, script, vocabulary, notes,
-- materials and parts (file paths). Row-level security can't hide columns, so this revokes the
-- table-wide SELECT from the API roles and grants it back only on the structure columns the course
-- outline needs (titles, order, duration, type, objectives). The content columns are now read only by
-- the server (service role) after it checks the user owns the course (src/lib/courses/queries.ts,
-- getLessonContent). The row policy from 0028 still applies on top of this.
--
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.
-- Anything that does select("*") on course_lessons with the normal client will now fail with
-- "permission denied" — the app code was changed to name its columns.

revoke select on public.course_lessons from anon, authenticated;

grant select (
  id, unit_id, course_id, title, title_en, title_ko, sort_order, duration_minutes, content_type, objectives, objectives_en
) on public.course_lessons to anon, authenticated;
