-- Course category: the lane a course sits in on the shop and My Courses pages
-- ("four-skills" = دوره‌های چهارمهارت, "specialized" = دوره‌های تخصصی). Set per course in /admin/courses.
--
-- Run once in Supabase Dashboard → SQL Editor. Safe to re-run.

alter table public.courses add column if not exists category text not null default 'four-skills';
alter table public.courses drop constraint if exists courses_category_check;
alter table public.courses add constraint courses_category_check check (category in ('four-skills', 'specialized'));
