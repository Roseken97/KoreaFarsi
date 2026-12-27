"use client";
import Image from "next/image";
import Link from "next/link";
import {useCallback,useEffect,useRef,useState} from "react";
import {useI18n} from "@/lib/i18n/client";
import {answerStudio,startStudio} from "@/lib/practice/studio/actions";
import type {AnswerResult,Stage,StartResult,StudioSummary} from "@/lib/practice/studio/types";
import {Icon,KoreanOrText,phaseNames,SkillChip,skillOf,skillTitle,type Text} from "./StudioCommon";
import {StudioTask} from "./StudioTask";
import "./studio.css";

export type StudioRunnerProps = {courseSlug:string;lessonId:string;stage:Stage;base:string;lessonLabel:string;nextHref:string|null};
function HelpSheet({title,body,onClose,L}:{title:string;body:string;onClose:()=>void;L:Text}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal()},[]);
  return <dialog className="dialog-sheet studio-help-dialog" ref={dialog} onCancel={e=>{e.preventDefault();onClose()}} aria-label={title}><h3>{title}</h3><p>{body}</p><button type="button" className="cta" autoFocus onClick={onClose}>{L("متوجه شدم","Got it")}</button></dialog>;
}
function Header({title,subtitle,base,L,onHelp}:{title:string;subtitle:string;base:string;L:Text;onHelp:()=>void}){
  return <header className="top"><Link className="icon-btn back" href={base} aria-label={L("بازگشت","Back")}><Icon name="back"/></Link><div><b>{title}</b><small>{subtitle}</small></div><button type="button" className="icon-btn help" aria-label={L("راهنما","Help")} onClick={onHelp}><Icon name="help"/></button></header>;
}
function Summary({s,base,nextHref,L,onRetry,onHelp}:{s:StudioSummary;base:string;nextHref:string|null;L:Text;onRetry:()=>void;onHelp:()=>void}){
  const pass=s.passed&&s.saved;
  const next=pass?(s.stage<3?`${base}?stage=${s.stage+1}`:nextHref):null;
  return <><Header title={pass?L("نتیجهٔ تمرین","Practice results"):L("مرور مرحله","Review this stage")} subtitle={L("نتیجهٔ همین نوبت","This session's result")} base={base} L={L} onHelp={onHelp}/><section className="summary"><div className="summary-hero"><Image src="/practice/trophy.webp" alt="" width={74} height={74}/><h2>{pass?L("نوبت تمرین تموم شد!","Practice complete!"):L("این مرحله رو مرور کن","Review this stage")}</h2><p>{!s.saved?L("نتیجه هنوز ذخیره نشده است.","The result has not been saved."):pass?L("پاسخ‌های این نوبت را بررسی کن.","Review your answers for this round."):L(`برای ورود به مرحلهٔ بعد، حداقل ${s.pass}٪ پاسخ درست لازم است.`,`At least ${s.pass}% correct is required to continue.`)}</p></div>
    <div className="stats"><div className="stat"><b className="ltr">{s.score===null?"—":`${s.score}%`}</b><small>{L("پاسخ درست","Correct answers")}</small></div><div className="stat"><b>{s.correct}</b><small>{L("درست","Correct")}</small></div><div className="stat"><b>{Math.max(0,s.assessed-s.correct)}</b><small>{L("نیاز به مرور","To review")}</small></div></div>
    <div className="skill-rows">{s.skills.map(r=>{const pct=r.assessed?100*r.correct/r.assessed:0;return <div className="skill-row" key={r.skill}><b>{skillTitle(r.skill,L)}</b><span className="bar"><i className={pct<s.pass?"low":""} style={{width:`${pct}%`}}/></span><span className="val">{r.assessed?`${r.correct}/${r.assessed}`:"—"}</span></div>})}</div>
    {s.stage===3&&<div className="exam-result">{L("ارزیابی پایانی:","Final assessment:")} <b className="ltr">{s.score===null?"—":`${s.score}%`}</b><span>{pass?L("حد نصاب کسب شد","Passed"):L("نیازمند مرور","Review needed")}</span></div>}
    {s.mistakes.length>0&&<div className="review-box"><strong>{L("مرور هدفمند","Targeted review")}</strong>{s.mistakes.map(m=>m.concept).join(" · ")}<details><summary>{L("توضیح پاسخ‌های اشتباه","Review incorrect responses")}</summary>{s.mistakes.map((m,i)=><div key={`${m.concept}-${i}`}><p><b>{m.prompt}</b></p><p><KoreanOrText text={Array.isArray(m.answer)?m.answer.join(" · "):m.answer}/></p><p>{m.explanation}</p></div>)}</details></div>}
    {s.total>s.assessed&&<p className="note">{L(`${s.total-s.assessed} تمرین بدون ارزیابی، در نمره حساب نشده است.`,` ${s.total-s.assessed} unassessed practice item(s) excluded from the score.`)}</p>}
  </section><footer className="foot">{next&&<Link className="cta" href={next}><Icon name="arrow"/>{s.stage===3?L("رفتن به درس بعد","Go to the next lesson"):L("رفتن به مرحلهٔ بعد","Go to the next stage")}</Link>}<button type="button" className="cta review-cta" onClick={onRetry}><Icon name="reset"/>{L("تمرین دوباره","Practise again")}</button><div className="foot-note">{L("نمرهٔ تمرینی؛ معادل نمرهٔ رسمی TOPIK نیست.","Practice score; not an official TOPIK result.")}</div></footer></>;
}
/** An authenticated, server-graded question at a time; the browser receives no answer key. */
export function StudioRunner({courseSlug,lessonId,stage,base,lessonLabel,nextHref}:StudioRunnerProps){
  const {locale}=useI18n();const L:Text=(fa,en)=>locale==="en"?en:fa;
  const [session,setSession]=useState<StartResult|null>(null);
  const [pending,setPending]=useState<AnswerResult|null>(null);
  const [summary,setSummary]=useState<StudioSummary|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [help,setHelp]=useState(false);
  const started=useRef(false),request=useRef(false);
  const begin=useCallback(async()=>{
    if(request.current)return; request.current=true;setBusy(true);setError("");setPending(null);setSummary(null);setSession(null);
    try{const r=await startStudio({courseSlug,lessonId,stage});if(r.ok)setSession(r.data);else setError(r.error)}catch{setError("ارتباط با سرور برقرار نشد. دوباره تلاش کن.")}finally{request.current=false;setBusy(false)}
  },[courseSlug,lessonId,stage]);
  useEffect(()=>{if(started.current)return;started.current=true;void begin();},[begin]);
  const submit=async(response:string|string[],selfCheck?:boolean)=>{
    if(!session||pending||request.current)return;request.current=true;setBusy(true);setError("");
    try{const r=await answerStudio({sessionId:session.sessionId,questionId:session.question.id,response,selfCheck});if(r.ok)setPending(r.data);else setError(r.error)}catch{setError(L("ارتباط قطع شد. دوباره پاسخ را ثبت کن.","Connection interrupted. Try submitting again."))}finally{request.current=false;setBusy(false)}
  };
  function advance(){if(!pending||!session)return;if(pending.summary){setSummary(pending.summary);setPending(null);return;}if(pending.next){setSession({...session,question:pending.next,index:pending.index,total:pending.total});setPending(null);setError("");}else setError(L("نتیجهٔ تمرین در دسترس نیست؛ دوباره وارد شو.","The result is unavailable; reopen practice."));}
  const theme=summary?"vocab":session?skillOf(session.question.skill,session.question.kind):"alphabet";
  return <div className="kf-universal" dir={locale==="en"?"ltr":"rtl"}><article className="phone" data-skill={theme}>
    {summary?<Summary s={summary} base={base} nextHref={nextHref} L={L} onRetry={()=>void begin()} onHelp={()=>setHelp(true)}/>:session?<><Header title={L("تمرین درس","Lesson practice")} subtitle={lessonLabel} base={base} L={L} onHelp={()=>setHelp(true)}/><div className="track"><div className="rail" role="progressbar" aria-label={L("پیشرفت تمرین","Practice progress")} aria-valuenow={session.index+1} aria-valuemax={session.total} aria-valuemin={0}>{Array.from({length:session.total},(_,i)=><i key={i} className={i<session.index?"done":i===session.index?"now":""}/>)}</div><span className="counter">{String(session.index+1).padStart(2,"0")} / {String(session.total).padStart(2,"0")}</span></div><div className="step-row"><div className="phase">{phaseNames.map((_,i)=><i key={i} className={`phase-dot ${i===stage-1?"active":""}`}/>)}{L(phaseNames[stage-1][0],phaseNames[stage-1][1])}</div><SkillChip skill={session.question.skill} kind={session.question.kind} L={L}/></div>
      <StudioTask key={`${session.sessionId}:${session.question.id}`} question={session.question} stage={stage} L={L} busy={busy} feedback={pending?.feedback??null} submitted={pending!==null} error={error||undefined} onSubmit={(r,s)=>void submit(r,s)} onContinue={advance}/></>:<><Header title={L("تمرین درس","Lesson practice")} subtitle={lessonLabel} base={base} L={L} onHelp={()=>setHelp(true)}/><div className="summary"><div className="summary-hero"><Image src="/practice/lesson-intro.webp" width={74} height={74} alt=""/><h2>{busy?L("در حال آماده‌سازی…","Preparing practice…"):L("تمرین در دسترس نیست","Practice unavailable")}</h2><p>{error||L("لطفاً کمی صبر کن.","Please wait.")}</p></div></div>{!busy&&<footer className="foot"><button type="button" className="cta" onClick={()=>void begin()}><Icon name="reset"/>{L("تلاش دوباره","Try again")}</button><Link className="foot-note" href={base}>{L("بازگشت به مراحل","Back to stages")}</Link></footer>}</>}
    {help&&<HelpSheet L={L} title={L("راهنما","Help")} body={summary?L("این نتیجه فقط پاسخ‌های ثبت‌شدهٔ همین نوبت را نشان می‌دهد. تمرین‌های بدون نمره در درصد لحاظ نشده‌اند.","This shows only saved answers in this round; unassessed drills are excluded."):stage===3?L("در مرحلهٔ ارزیابی، توضیح پاسخ‌ها در پایان نمایش داده می‌شود.","In assessment, explanations appear at the end."):session?.question.payload.subtitle??L("پاسخ رو انتخاب کن و بررسی پاسخ رو بزن.","Choose your answer and check it.")} onClose={()=>setHelp(false)}/>}
  </article></div>;
}
