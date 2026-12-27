import type { BankItem,Kind } from './types';

export const PROFILES = {
  hangul: '입문 · آشنایی با هانگول', beginner: '۱–۲ · مقدماتی', intermediate: '۳–۴ · متوسط', advanced: '۵–۶ · پیشرفته', topik1: 'TOPIK I · تمرین غیررسمی', topik2: 'TOPIK II · تمرین غیررسمی',
} as const;
export type Profile = keyof typeof PROFILES;
export const SKILLS = { hangul:'هانگول', vocabulary:'واژگان', listening:'شنیدن', grammar:'گرامر', reading:'خواندن', writing:'نوشتن', speaking:'مکالمه' } as const;
export type Skill = keyof typeof SKILLS;
export type Mode = 'inherit'|'off'|'legacy';
export type Rule = { course_id:string; enabled:boolean; profile:Profile; counts:[number,number,number]; pass:number };
export type Source = { lesson_id:string; course_id:string; objective:string; body:string; skills:Skill[]; audio_text:string|null; audio_url:string|null; approved:boolean; source_revision?:string };
export type AdminLesson = { id:string; course_id:string; title:string; kind:string|null; unit:string; legacy:boolean; suggested:Source; source:Source|null; mode:Mode; items:BankItem[] };
export type AdminCourse = { id:string; title:string; rules:Rule; lessons:AdminLesson[] };
export type AdminData = { courses:AdminCourse[]; schemaError:boolean; voiceConfigured:boolean };
export function defaults(course_id:string):Rule{return {course_id,enabled:false,profile:'hangul',counts:[8,10,10],pass:70}}

export function questionAllowed(profile:Profile,skill:Skill,kind:Kind):boolean {
 if(profile==='topik1'&&['writing','speaking','hangul'].includes(skill))return false;
 if(profile==='topik2'&&['speaking','hangul'].includes(skill))return false;
 if(profile!=='hangul'&&(kind==='trace'||kind==='build'))return false;
 if(!['topik1','topik2'].includes(profile)&&kind==='topik')return false;
 if(kind==='listen'&&skill!=='listening'&&skill!=='hangul')return false;
 if(kind==='shadow'&&skill!=='speaking'&&skill!=='hangul')return false;
 if(kind==='trace'&&skill!=='hangul'&&skill!=='writing')return false;
 if(profile==='topik1'&&kind==='type')return false;
 return true;
}
export function currentItems(lesson:AdminLesson){return lesson.source?.approved&&lesson.source.source_revision?lesson.items.filter(i=>i.source_revision===lesson.source?.source_revision):[];}
