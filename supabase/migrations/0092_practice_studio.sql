-- Additive, opt-in. No existing curriculum, entitlements, progress, payment, or manual practice is changed.
-- All private questions, answer keys, sources, and attempts are server-only (service_role).
create table if not exists public.practice_studio_rules (
 course_id uuid primary key references public.courses(id) on delete cascade,
 enabled boolean not null default false,
 profile text not null default 'hangul' check(profile in ('hangul','beginner','intermediate','advanced','topik1','topik2')),
 counts integer[] not null default array[8,10,10] check(array_length(counts,1)=3 and cardinality(counts)=3 and array_position(counts,null) is null and counts <@ array[8,9,10,11,12]),
 pass integer not null default 70 check(pass between 50 and 100),
 updated_at timestamptz not null default now()
);
create table if not exists public.practice_studio_sources (
 lesson_id uuid primary key references public.course_lessons(id) on delete cascade,
 course_id uuid not null references public.courses(id) on delete cascade,
 objective text not null default '',
 body text not null default '',
 skills text[] not null default '{}',
 audio_text text,
 audio_url text,
 approved boolean not null default false,
 source_revision uuid not null default gen_random_uuid(),
 updated_at timestamptz not null default now()
);
create index if not exists practice_studio_sources_course_idx on public.practice_studio_sources(course_id);
create table if not exists public.practice_studio_bank (
 id uuid primary key default gen_random_uuid(),
 course_id uuid not null references public.courses(id) on delete cascade,
 lesson_id uuid not null references public.course_lessons(id) on delete cascade,
 concept text not null check(length(concept) between 1 and 200),
 stage smallint not null check(stage between 1 and 3),
 skill text not null check(skill in ('hangul','vocabulary','listening','grammar','reading','writing','speaking')),
 kind text not null check(kind in ('build','trace','vocab','match','listen','grammar','order','type','read','dialogue','shadow','topik')),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 status text not null default 'draft' check(status in ('draft','approved','archived')),
 source text not null default '',
 source_revision uuid not null,
 updated_at timestamptz not null default now()
);
create index if not exists practice_studio_bank_lesson_idx on public.practice_studio_bank(lesson_id,stage,status);
create index if not exists practice_studio_bank_course_idx on public.practice_studio_bank(course_id,status);
create table if not exists public.practice_studio_overrides (
 lesson_id uuid primary key references public.course_lessons(id) on delete cascade,
 mode text not null default 'inherit' check(mode in ('inherit','off','legacy')),
 updated_at timestamptz not null default now()
);
create table if not exists public.practice_studio_sessions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 course_id uuid not null references public.courses(id) on delete cascade,
 lesson_id uuid not null references public.course_lessons(id) on delete cascade,
 course_slug text not null,
 source_revision uuid not null,
 stage smallint not null check(stage between 1 and 3),
 pass smallint not null check(pass between 50 and 100),
 questions jsonb not null check(jsonb_typeof(questions)='array' and jsonb_array_length(questions) between 8 and 12),
 marks jsonb not null default '[]' check(jsonb_typeof(marks)='array'),
 cursor integer not null default 0 check(cursor between 0 and 12),
 summary jsonb,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '24 hours',
 completed_at timestamptz
);
create unique index if not exists practice_studio_session_active_idx on public.practice_studio_sessions(user_id,lesson_id,stage) where completed_at is null;
create index if not exists practice_studio_session_history_idx on public.practice_studio_sessions(user_id,lesson_id,created_at desc);
create table if not exists public.practice_studio_scores (
 user_id uuid not null references auth.users(id) on delete cascade,
 lesson_id uuid not null references public.course_lessons(id) on delete cascade,
 stage smallint not null check(stage between 1 and 3),
 best_score smallint not null check(best_score between 0 and 100),
 updated_at timestamptz not null default now(),
 primary key(user_id,lesson_id,stage)
);
alter table public.practice_studio_rules enable row level security;
alter table public.practice_studio_sources enable row level security;
alter table public.practice_studio_bank enable row level security;
alter table public.practice_studio_overrides enable row level security;
alter table public.practice_studio_sessions enable row level security;
alter table public.practice_studio_scores enable row level security;
revoke all on public.practice_studio_rules,public.practice_studio_sources,public.practice_studio_bank,public.practice_studio_overrides,public.practice_studio_sessions,public.practice_studio_scores from public,anon,authenticated;
grant select,insert,update,delete on public.practice_studio_rules,public.practice_studio_sources,public.practice_studio_bank,public.practice_studio_overrides,public.practice_studio_sessions,public.practice_studio_scores to service_role;
-- A meaningful source change invalidates all prior questions atomically; previous rows remain archived.
create or replace function public.practice_studio_source_revision() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.course_id<>old.course_id or new.lesson_id<>old.lesson_id then raise exception 'source target cannot change'; end if;
 if row(new.objective,new.body,new.skills,new.audio_text,new.audio_url,new.approved)
     is distinct from row(old.objective,old.body,old.skills,old.audio_text,old.audio_url,old.approved) then
   new.source_revision=gen_random_uuid();
   update public.practice_studio_bank set status='archived',updated_at=now() where lesson_id=old.lesson_id and status<>'archived';
 else new.source_revision=old.source_revision;
 end if;
 return new;
end $$;
drop trigger if exists studio_source_revision on public.practice_studio_sources;
create trigger studio_source_revision before update on public.practice_studio_sources for each row execute function public.practice_studio_source_revision();
create or replace function public.practice_studio_bank_revision() returns trigger
language plpgsql security invoker set search_path='' as $$
declare src public.practice_studio_sources%rowtype;
begin
 if new.status='archived' then return new; end if;
 -- Lock source against simultaneous edit and stale draft publish.
 select * into src from public.practice_studio_sources where lesson_id=new.lesson_id and course_id=new.course_id for share;
 if not found or not src.approved or src.source_revision is distinct from new.source_revision then raise exception 'stale or unapproved source revision'; end if;
 return new;
end $$;
drop trigger if exists studio_bank_revision on public.practice_studio_bank;
create trigger studio_bank_revision before insert or update on public.practice_studio_bank for each row execute function public.practice_studio_bank_revision();
revoke all on function public.practice_studio_source_revision(),public.practice_studio_bank_revision() from public,anon,authenticated;
grant execute on function public.practice_studio_source_revision(),public.practice_studio_bank_revision() to service_role;
-- Atomic compare-and-set. Only the authenticated, access-checked Next server computes grade/summary.
-- Existing lesson_progress is updated ONLY for an existing practice card that passes stage 3.
create or replace function public.practice_studio_commit(
 p_session uuid, p_user uuid, p_cursor integer, p_question uuid, p_mark jsonb,
 p_summary jsonb default null, p_questions jsonb default null
) returns boolean language plpgsql security invoker set search_path='' as $$
declare s public.practice_studio_sessions%rowtype;
begin
 select * into s from public.practice_studio_sessions where id=p_session and user_id=p_user for update;
 if not found or s.completed_at is not null or s.expires_at<=now() or s.cursor<>p_cursor then return false; end if;
 if not exists(select 1 from public.practice_studio_sources where lesson_id=s.lesson_id and course_id=s.course_id and approved and source_revision=s.source_revision) then return false; end if;
 if (s.questions->p_cursor->'private'->>'id') is distinct from p_question::text or (p_mark->>'questionId') is distinct from p_question::text then return false; end if;
 if (p_cursor+1=jsonb_array_length(s.questions)) <> (p_summary is not null) then return false; end if;
 if p_questions is not null then
   if s.stage=3 or jsonb_typeof(p_questions)<>'array' or jsonb_array_length(p_questions)<>jsonb_array_length(s.questions) then return false; end if;
   -- No previously answered question may be replaced or reordered.
   if exists(select 1 from generate_series(0,p_cursor) i where p_questions->i is distinct from s.questions->i) then return false; end if;
 end if;
 update public.practice_studio_sessions set cursor=cursor+1, marks=marks||jsonb_build_array(p_mark), questions=coalesce(p_questions,questions),
 summary=p_summary, completed_at=case when p_summary is not null then now() else null end where id=p_session;
 if p_summary is not null and p_summary->>'score' is not null then
   insert into public.practice_studio_scores(user_id,lesson_id,stage,best_score)
    values(s.user_id,s.lesson_id,s.stage,(p_summary->>'score')::smallint)
    on conflict(user_id,lesson_id,stage) do update set best_score=greatest(practice_studio_scores.best_score,excluded.best_score),updated_at=now();
   if s.stage=3 and (p_summary->>'passed')::boolean and exists(select 1 from public.course_lessons where id=s.lesson_id and course_id=s.course_id and kind='practice') then
     insert into public.lesson_progress(user_id,lesson_id,is_done,completed_at) values(s.user_id,s.lesson_id,true,now())
      on conflict(user_id,lesson_id) do update set is_done=true,completed_at=coalesce(lesson_progress.completed_at,excluded.completed_at);
   end if;
 end if;
 return true;
end $$;
revoke all on function public.practice_studio_commit(uuid,uuid,integer,uuid,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.practice_studio_commit(uuid,uuid,integer,uuid,jsonb,jsonb,jsonb) to service_role;
