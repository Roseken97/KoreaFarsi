-- Attach scheduled activities to the exact course card they represent.
alter table public.planner_tasks add column if not exists lesson_id uuid references public.course_lessons(id) on delete set null;
alter table public.planner_tasks add column if not exists activity_kind text;
alter table public.planner_tasks add column if not exists task_title text;
alter table public.planner_tasks add column if not exists task_href text;

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.planner_tasks'::regclass
      and conname = 'planner_tasks_activity_kind_check'
  ) then
    alter table public.planner_tasks add constraint planner_tasks_activity_kind_check
      check (activity_kind is null or activity_kind in ('watch','study','practice','review','speak'));
  end if;
end $$;

create index if not exists planner_tasks_lesson_id_idx
  on public.planner_tasks(lesson_id) where lesson_id is not null;
