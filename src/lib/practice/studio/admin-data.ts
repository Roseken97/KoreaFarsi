import 'server-only';
import {getAdminUser,hasAdminRole} from '@/lib/admin';
import {supabaseAdmin} from '@/lib/supabase/admin';
import {isChatConfigured} from '@/lib/chat-agent/config';
import {sanitizeExercises} from '@/lib/practice/exercises';
import {sanitizeSet} from '@/lib/practice/staged';
import {type AdminData,type Source,type Rule,type Mode,type Skill,defaults} from './admin-types';
import type {BankItem} from './types';

export async function studioAdmin() {
 const admin=await getAdminUser(), store=supabaseAdmin();
 if(!admin || !hasAdminRole(admin,['superadmin','admin','editor']) || !store) throw new Error('دسترسی ندارید.');
 return {admin,store};
}
type LessonData={id:string;course_id:string;unit_id:string;kind:string|null;title:string;sort_order:number;objectives:string|null;script:string|null;slides:unknown;vocabulary:unknown;practice_set:unknown;exercises:unknown};
const SKILL_KEYS: Skill[]=['hangul','vocabulary','listening','grammar','reading','writing','speaking'];
const text=(v:unknown)=>typeof v==='string'?v.trim():'';
function suggest(lesson:LessonData):Source {
 const vocab=Array.isArray(lesson.vocabulary)?lesson.vocabulary.map(v=>v&&typeof v==='object'?`${text(v.ko)} — ${text(v.fa)}`:'').filter(v=>v.trim()!=='—').join('\n'):'';
 const slides=Array.isArray(lesson.slides)?lesson.slides.map(s=>s&&typeof s==='object'?[s.title,s.body,s.ko].map(text).filter(Boolean).join('\n'):'').filter(Boolean).join('\n'):'';
 const set=sanitizeSet(lesson.practice_set);
 const body=[text(lesson.script),slides,vocab,set?JSON.stringify(set):''].filter(Boolean).join('\n\n').slice(0,12000);
 return {lesson_id:lesson.id,course_id:lesson.course_id,objective:text(lesson.objectives)||(set?'شناخت، تشخیص و تمرین حروف تدریس‌شده: '+set.letters.join('، '):''),body,skills:set?['hangul']:lesson.kind&&SKILL_KEYS.includes(lesson.kind as Skill)?[lesson.kind as Skill]:[],audio_text:null,audio_url:null,approved:false};
}
async function allRows<T>(read:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown}>){
 const data:T[]=[];for(let from=0;;from+=500){const page=await read(from,from+499);if(page.error)return {data:null,error:page.error};const rows=page.data??[];data.push(...rows);if(rows.length<500)return {data,error:null};}
}
export async function loadPracticeAdmin():Promise<AdminData>{
 const {store}=await studioAdmin();
 const [{data:courses,error:ce},{data:units,error:ue},{data:lessons,error:le},{data:rules,error:re},{data:items,error:ie},{data:overrides,error:oe},{data:sources,error:se}]=await Promise.all([
 allRows((a,b)=>store.from('courses').select('id,title').order('sort_order').order('id').range(a,b)),
 allRows((a,b)=>store.from('course_units').select('id,course_id,title,sort_order').order('id').range(a,b)),
 allRows((a,b)=>store.from('course_lessons').select('id,course_id,unit_id,kind,title,sort_order,objectives,script,slides,vocabulary,practice_set,exercises').order('id').range(a,b)),
 allRows((a,b)=>store.from('practice_studio_rules').select('*').order('course_id').range(a,b)),allRows((a,b)=>store.from('practice_studio_bank').select('*').neq('status','archived').order('id').range(a,b)),
 allRows((a,b)=>store.from('practice_studio_overrides').select('*').order('lesson_id').range(a,b)),allRows((a,b)=>store.from('practice_studio_sources').select('*').order('lesson_id').range(a,b))
 ]);
 if(ce||ue||le) throw new Error('بارگذاری دوره‌ها ممکن نشد.');
 const unitMap=new Map((units??[]).map(u=>[u.id,u]));
 const ruleMap=new Map((rules??[]).map(r=>[r.course_id,r as Rule]));
 const sourceMap=new Map((sources??[]).map(s=>[s.lesson_id,s as Source]));
 const overrideMap=new Map((overrides??[]).map(o=>[o.lesson_id,o.mode as Mode]));
 const itemsMap=new Map<string,BankItem[]>();
 for(const i of (items??[]) as BankItem[]){const group=itemsMap.get(i.lesson_id)??[];group.push(i);itemsMap.set(i.lesson_id,group)}
 return {schemaError:!!(re||ie||oe||se),voiceConfigured:isChatConfigured(),courses:(courses??[]).map(c=>({
 id:c.id,title:c.title,rules:ruleMap.get(c.id)??defaults(c.id),lessons:((lessons??[]) as LessonData[]).filter(l=>l.course_id===c.id).sort((a,b)=>(unitMap.get(a.unit_id)?.sort_order??0)-(unitMap.get(b.unit_id)?.sort_order??0)||a.sort_order-b.sort_order).map(l=>({id:l.id,course_id:l.course_id,title:l.title,kind:l.kind,unit:unitMap.get(l.unit_id)?.title??'',legacy:!!sanitizeSet(l.practice_set)||sanitizeExercises(l.exercises).length>0,suggested:suggest(l),source:sourceMap.get(l.id)??null,mode:overrideMap.get(l.id)??'inherit',items:itemsMap.get(l.id)??[]}))
 }))};
}
