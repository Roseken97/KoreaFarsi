"use server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";
import { studioContext,studioAccess,UUID } from "./service";
import { answerLabel,chooseRound,grade,summarize,adaptAfterMistake,type Snapshot,type Mark } from "./engine";
import type { AnswerResult,Result,Stage,StartResult,StudioSummary } from "./types";
type Session={id:string;user_id:string;course_id:string;course_slug:string;lesson_id:string;source_revision:string;stage:Stage;pass:number;questions:Snapshot[];marks:Mark[];cursor:number;summary:StudioSummary|null;completed_at:string|null;expires_at:string};
function fail<T>(error:string):Result<T>{return {ok:false,error};}
const active=(s:Session)=>!s.completed_at&&Date.parse(s.expires_at)>Date.now();
const startData=(s:Session):Result<StartResult>=>{
 const q=s.questions[s.cursor]?.public;
 return q?{ok:true,data:{sessionId:s.id,stage:s.stage,pass:s.pass,question:q,index:s.cursor,total:s.questions.length}}:fail("تمرین در دسترس نیست.");
};
export async function startStudio(input:{courseSlug:string;lessonId:string;stage:Stage}):Promise<Result<StartResult>>{
 if(!input||![1,2,3].includes(input.stage)||typeof input.lessonId!=="string")return fail("درخواست نامعتبر.");
 const c=await studioContext(input.courseSlug,input.lessonId);
 if(!c)return fail("تمرین فعال نیست یا دسترسی ندارید.");
 const {store,user,availability,bank,courseId}=c;
 const stage=input.stage;
 if(stage>1&&availability.best[stage-2]!==null&&availability.best[stage-2]!>=availability.pass){/* allowed */}
 else if(stage>1)return fail("ابتدا مرحلهٔ قبلی را با موفقیت تمام کن.");
 const {data:existing,error:ee}=await store.from("practice_studio_sessions").select("*").eq("user_id",user.id).eq("lesson_id",input.lessonId).eq("stage",stage).is("completed_at",null).maybeSingle();
 if(ee)return fail("بازیابی تمرین ممکن نشد. دوباره تلاش کن.");
 if(existing){
   const s=existing as Session;
   if(active(s)&&s.pass===availability.pass&&s.source_revision===c.sourceRevision)return startData(s);
   const {error}=await store.from("practice_studio_sessions").update({completed_at:new Date().toISOString()}).eq("id",s.id).eq("user_id",user.id).is("completed_at",null);
   if(error)return fail("بازیابی تمرین ممکن نشد.");
 }
 const {data:history,error:he}=await store.from("practice_studio_sessions").select("summary,questions,marks").eq("user_id",user.id).eq("lesson_id",input.lessonId).not("summary","is",null).order("created_at",{ascending:false}).limit(5);
 if(he)return fail("بازیابی سوابق ممکن نشد.");
 const weak=new Set<string>();
 // Most recent evidence first: successful concepts not in prior mistakes naturally fade after five attempts.
 const recent=new Map<string,boolean>();
 for(const row of history??[]){const qs=row.questions as Snapshot[],ms=row.marks as Mark[];for(let i=ms.length-1;i>=0;i--){const mark=ms[i],concept=qs[i]?.private.concept;if(concept&&mark.correct!==null&&!recent.has(concept))recent.set(concept,!mark.correct);}}
 for(const [concept,wrong] of recent)if(wrong)weak.add(concept);
 const round=chooseRound(bank,stage,availability.counts[stage-1],weak);
 if(!round.length)return fail("بانک سؤال کامل نیست؛ منتظر تکمیل مدرس بمان.");
 const {data,error}=await store.from("practice_studio_sessions").insert({user_id:user.id,course_id:courseId,course_slug:input.courseSlug,lesson_id:input.lessonId,source_revision:c.sourceRevision,stage,pass:availability.pass,questions:round}).select("*").single();
 if(error){
   if(error.code==="23505"){
     const {data:race}=await store.from("practice_studio_sessions").select("*").eq("user_id",user.id).eq("lesson_id",input.lessonId).eq("stage",stage).is("completed_at",null).maybeSingle();
     if(race&&active(race as Session))return startData(race as Session);
   }
   return fail("شروع تمرین ممکن نشد.");
 }
 return startData(data as Session);
}
function responseFor(s:Session,answeredIndex:number):Result<AnswerResult>{
 const q=s.questions[answeredIndex]?.private,m=s.marks[answeredIndex];
 if(!q||!m)return fail("وضعیت تمرین تغییر کرده است. دوباره وارد شو.");
 const feedback=s.stage===3?null:{correct:m.correct,explanation:q.payload.explanation,answer:m.correct===null?undefined:answerLabel(q)};
 const summary=s.summary?{...s.summary,saved:true}:undefined;
 return {ok:true,data:{feedback,next:s.questions[s.cursor]?.public??null,index:s.cursor,total:s.questions.length,summary}};
}
export async function answerStudio(input:{sessionId:string;questionId:string;response:string|string[];selfCheck?:boolean}):Promise<Result<AnswerResult>>{
 if(!input||typeof input.sessionId!=="string"||typeof input.questionId!=="string"||!UUID.test(input.sessionId)||!UUID.test(input.questionId))return fail("درخواست نامعتبر.");
 const [user,store]=[await getCurrentUser(),supabaseAdmin()];
 if(!user||!store)return fail("ابتدا وارد حساب شو.");
 const read=async()=>await store.from("practice_studio_sessions").select("*").eq("id",input.sessionId).eq("user_id",user.id).maybeSingle();
 const {data,error}=await read();if(error||!data)return fail("تمرین پیدا نشد.");
 const s=data as Session;
 const access=await studioAccess(s.course_slug,s.lesson_id);
 if(!access||access.user.id!==user.id||access.found.outline.course.id!==s.course_id)return fail("دسترسی ندارید.");
 // Retry after a committed response, even if the request/response was interrupted.
 if(s.cursor>0&&s.marks[s.cursor-1]?.questionId===input.questionId)return responseFor(s,s.cursor-1);
 if(!active(s))return fail("زمان این تمرین تمام شده؛ دوباره شروع کن.");
 const context=await studioContext(s.course_slug,s.lesson_id);
 if(!context||context.sourceRevision!==s.source_revision)return fail("محتوای تمرین به‌روز شده است؛ دوباره شروع کن.");
 if(s.stage>1&&(context.availability.best[s.stage-2]??-1)<s.pass)return fail("مرحلهٔ قبلی هنوز کامل نشده است.");
 const q=s.questions[s.cursor]?.private;
 if(!q||q.id!==input.questionId)return fail("سؤال فعلی تغییر کرده است. دوباره وارد تمرین شو.");
 const correct=grade(q,input.response,input.selfCheck);
 if(correct===undefined)return fail("ابتدا پاسخ کامل را انتخاب کن.");
 const mark:Mark={questionId:q.id,correct};
 const marks=[...s.marks,mark];
 const done=s.cursor+1===s.questions.length;
 const questions=correct===false?adaptAfterMistake(s.questions,s.cursor,context.bank,s.stage):s.questions;
 const summary=done?summarize(questions,marks,s.stage,s.pass):null;
 const result=await store.rpc("practice_studio_commit",{p_session:s.id,p_user:user.id,p_cursor:s.cursor,p_question:q.id,p_mark:mark,p_summary:summary,p_questions:questions===s.questions?null:questions});
 if(result.error)return fail("ذخیرهٔ پاسخ ممکن نشد. دوباره تلاش کن.");
 if(result.data!==true){
    const fresh=await read();
    if(fresh.data){const r=fresh.data as Session;if(r.marks[r.cursor-1]?.questionId===q.id)return responseFor(r,r.cursor-1);}
    return fail("وضعیت تمرین تغییر کرده است. دوباره وارد شو.");
 }
 if(done)revalidatePath(`/courses/${s.course_slug}`,"layout");
 return responseFor({...s,questions,marks,cursor:s.cursor+1,summary,completed_at:done?new Date().toISOString():null},s.cursor);
}
