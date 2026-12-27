import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
const sql=readFileSync(new URL('../../supabase/migrations/0092_practice_studio.sql',import.meta.url),'utf8');
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users(id uuid primary key);
create table public.courses(id uuid primary key);
create table public.course_lessons(id uuid primary key,course_id uuid references public.courses,kind text);
create table public.lesson_progress(user_id uuid,lesson_id uuid,is_done bool,completed_at timestamptz,unique(user_id,lesson_id));
grant select,insert,update on public.lesson_progress to service_role;
grant select on public.course_lessons to service_role;
`);
await db.exec(sql);await db.exec(sql);
const U='00000000-0000-0000-0000-000000000001',V='00000000-0000-0000-0000-000000000002',C='00000000-0000-0000-0000-000000000003',L='00000000-0000-0000-0000-000000000004',N='00000000-0000-0000-0000-000000000005';
await db.query('insert into auth.users values($1),($2)',[U,V]);
await db.query('insert into courses values($1)',[C]);
await db.query("insert into course_lessons values($1,$2,'practice'),($3,$2,'lesson')",[L,C,N]);
for(const r of ['anon','authenticated']){
 const result=await db.query("select has_table_privilege($1,'public.practice_studio_bank','select') as can_read,has_function_privilege($1,'public.practice_studio_commit(uuid,uuid,integer,uuid,jsonb,jsonb,jsonb)','execute') as can_commit",[r]);assert.equal(result.rows[0].can_read,false);assert.equal(result.rows[0].can_commit,false);
}
await db.query("insert into practice_studio_sources(lesson_id,course_id,objective,body,approved) values($1,$2,'goal','body',true),($3,$2,'goal','body',true)",[L,C,N]);
const questions=Array.from({length:8},(_,i)=>({private:{id:'00000000-0000-0000-0000-0000000000'+String(i+10)},public:{}}));
for(const [lesson,expected] of [[L,true],[N,false]]){
 const row=await db.query("insert into practice_studio_sessions(user_id,course_id,lesson_id,course_slug,source_revision,stage,pass,questions) values($1,$2,$3,'test',(select source_revision from practice_studio_sources where lesson_id=$3),3,70,$4) returning id",[U,C,lesson,JSON.stringify(questions)]);
 const sid=row.rows[0].id;
 const q=questions[0].private.id;
 const commit=async(user,i,id,summary=null)=>{const a=await db.query('select public.practice_studio_commit($1,$2,$3,$4,$5,$6) as result',[sid,user,i,id,JSON.stringify({questionId:id,correct:true}),summary?JSON.stringify(summary):null]);return a.rows[0].result;};
 await db.exec('set role service_role');
 assert.equal(await commit(V,0,q),false);
 assert.equal(await commit(U,0,q,{score:100,passed:true}),false);
 for(let i=0;i<8;i++){assert.equal(await commit(U,i,questions[i].private.id,i===7?{score:100,passed:true}:null),true);}
 assert.equal(await commit(U,7,questions[7].private.id,{score:100,passed:true}),false);
 await db.exec('reset role');
 assert.equal((await db.query('select is_done from lesson_progress where lesson_id=$1',[lesson])).rows.length>0,expected);
 assert.equal((await db.query('select best_score from practice_studio_scores where lesson_id=$1',[lesson])).rows[0].best_score,100);
}
assert.equal((await db.query("select count(*)::int as n from practice_studio_sessions where cursor=8 and completed_at is not null")).rows[0].n,2);
const src=(await db.query('select source_revision from practice_studio_sources where lesson_id=$1',[L])).rows[0].source_revision;
await db.query("insert into practice_studio_bank(course_id,lesson_id,concept,stage,skill,kind,payload,status,source_revision) values($1,$2,'concept',1,'hangul','vocab','{}','approved',$3)",[C,L,src]);
await db.query("update practice_studio_sources set updated_at=now() where lesson_id=$1",[L]);
assert.equal((await db.query('select status from practice_studio_bank where lesson_id=$1',[L])).rows[0].status,'approved');
await db.query("update practice_studio_sources set body='changed' where lesson_id=$1",[L]);
assert.equal((await db.query('select status from practice_studio_bank where lesson_id=$1',[L])).rows[0].status,'archived');
await assert.rejects(db.query("insert into practice_studio_bank(course_id,lesson_id,concept,stage,skill,kind,payload,status,source_revision) values($1,$2,'stale',1,'hangul','vocab','{}','approved',$3)",[C,L,src]),/stale or unapproved/);
console.log('PASS migration twice, private grants, ownership, stale/duplicate submit, atomic final score, practice-only completion');
await db.close();
