import "server-only";
import { getCurrentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getLessonWithCourse } from "@/lib/courses/queries";
import { isLessonUnlocked } from "@/lib/courses/types";
import { questionAllowed } from "./admin-types";
import { PROFILES,isReady,validateBankPayload,type BankItem,type Counts,type Profile,type StudioAvailability } from "./types";
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const goodSlug=(s:unknown):s is string=>typeof s==="string"&&s.length>0&&s.length<=200&&!s.includes("/");
export async function studioAccess(courseSlug:string,lessonId:string){
  if(!goodSlug(courseSlug)||!UUID.test(lessonId))return null;
  const [user,found]=await Promise.all([getCurrentUser(),getLessonWithCourse(courseSlug,lessonId)]);
  if(!user||!found||!found.outline.hasAccess||(!found.outline.preview&&!isLessonUnlocked(found.outline.units,found.outline.progress,lessonId)))return null;
  const store=supabaseAdmin();if(!store)return null;
  return {user,found,store};
}
export async function studioContext(courseSlug:string,lessonId:string){
  const access=await studioAccess(courseSlug,lessonId);if(!access)return null;
  const {store,user,found}=access;
  const courseId=found.outline.course.id;
  const [{data:rule,error},{data:override,error:oe}]=await Promise.all([
    store.from("practice_studio_rules").select("enabled,profile,counts,pass").eq("course_id",courseId).maybeSingle(),
    store.from("practice_studio_overrides").select("mode").eq("lesson_id",lessonId).maybeSingle()
  ]);
  if(error||oe||!rule?.enabled||(override&&override.mode!=="inherit")||!PROFILES.includes(rule.profile))return null;
  const counts=rule.counts as Counts;
  if(!Array.isArray(counts)||counts.length!==3||!counts.every(n=>Number.isInteger(n)&&n>=8&&n<=12)||!Number.isInteger(rule.pass)||rule.pass<50||rule.pass>100)return null;
  const [{data:source,error:se},{data:rows,error:be},{data:scores,error:pe}]=await Promise.all([
    store.from("practice_studio_sources").select("approved,source_revision,skills,audio_text,audio_url").eq("lesson_id",lessonId).eq("course_id",courseId).maybeSingle(),
    store.from("practice_studio_bank").select("*").eq("course_id",courseId).eq("lesson_id",lessonId).eq("status","approved").limit(600),
    store.from("practice_studio_scores").select("stage,best_score").eq("user_id",user.id).eq("lesson_id",lessonId)
  ]);
  if(se||be||pe||!source?.approved)return null;
  const bank=((rows??[]) as BankItem[]).filter(x=>x.source_revision===source.source_revision&&source.skills?.includes(x.skill)&&questionAllowed(rule.profile,x.skill,x.kind));
  const valid=bank.flatMap(x=>{const p=validateBankPayload(x.kind,x.payload);return p&&(!["listen","shadow"].includes(x.kind)||(p.audioText===source.audio_text&&(p.audioUrl??null)===(source.audio_url??null)))?[{...x,payload:p}]:[];});
  if(!isReady(valid,counts))return null;
  const best:[number|null,number|null,number|null]=[null,null,null];
  for(const s of scores??[])if([1,2,3].includes(s.stage))best[s.stage-1]=s.best_score;
  return {...access,courseId,sourceRevision:source.source_revision as string,bank:valid,availability:{pass:rule.pass,counts,best,profile:rule.profile as Profile}};
}
export async function getStudioAvailability(courseSlug:string,lessonId:string):Promise<StudioAvailability|null>{
  return (await studioContext(courseSlug,lessonId))?.availability??null;
}
