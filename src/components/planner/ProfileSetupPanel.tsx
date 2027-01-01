"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Notice } from "@/components/ui/Notice";
import { savePlan } from "@/lib/planner/actions";
import { TASK_CATEGORIES, type PlanLevel, type TaskCategory } from "@/lib/planner/types";
import type { Course } from "@/lib/courses/types";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { Profile } from "@/lib/profile";
import { ApprovedPlannerArt } from "./ApprovedPlannerArtView";
import type { plannerArt } from "./approvedPlannerArt";
import { dayOrder } from "./dayOrder";

const DAILY_MINUTES = [5, 10, 15, 30, 45, 60];
const STUDY_TIMES = ["morning", "noon", "evening", "night", "flexible"] as const;

/** Planner carousel page 1: profile header + the 5 questions that compute the plan's pace (sketch request). */
export function ProfileSetupPanel({
  courses,
  courseMinutes,
}: {
  profile: Profile | null;
  courses: Course[];
  courseMinutes: Record<string, number>;
}) {
  const { m, locale } = useI18n();
  const t = m.planner.setup;

  const level: PlanLevel = "all";
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [minutesPerDay, setMinutesPerDay] = useState<number | null>(null);
  const [studyTime, setStudyTime] = useState<(typeof STUDY_TIMES)[number] | null>(null);
  const [days, setDays] = useState<number[]>([]);
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  const [goal, setGoal] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggle<T>(list: T[], setList: (v: T[]) => void, value: T) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  const totalMinutes = useMemo(() => courseIds.reduce((sum, id) => sum + (courseMinutes[id] ?? 0), 0), [courseIds, courseMinutes]);
  const weeklyHours = ((minutesPerDay ?? 0) * days.length) / 60;
  const estimateWeeks = totalMinutes > 0 && weeklyHours > 0 ? Math.max(1, Math.ceil(totalMinutes / (weeklyHours * 60))) : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = step === 0 ? !goal : step === 1 ? courseIds.length === 0 : step === 2 ? minutesPerDay === null : step === 3 ? !studyTime || days.length === 0 : categories.length === 0;
    if (invalid) {
      setError(step === 1 ? t.errors.noCourses : en ? "Choose an option to continue." : "برای ادامه، گزینهٔ این مرحله را انتخاب کن.");
      return;
    }
    setError("");
    if (step < 4) {
      setStep((current) => current + 1);
      return;
    }
    if (!goal || !studyTime || minutesPerDay === null || !courseIds.length || !days.length || !categories.length) return setError(t.errors.invalid);
    setLoading(true);
    const result = await savePlan({ level, courseIds, hoursPerWeek: weeklyHours, daysOfWeek: days, categories, goal: `${goal}|${studyTime}` });
    setLoading(false);
    if (!result.ok) return setError(t.errors.generic);
    window.location.assign("/planner?tab=daily");
  }

  const en = locale === "en";
  const goals = [
    ["conversation",en?"Everyday conversation":"مکالمه روزمره"],
    ["topik",en?"TOPIK (I / II)":"آزمون TOPIK (I / II)"],
    ["travel",en?"Travel to Korea":"سفر به کره"],
    ["study-work",en?"Study & work":"تحصیل و کار"],
    ["balanced",en?"General fluency":"تسلط کلی زبان"],
  ] as const;
  const times = { morning:en?"Morning":"صبح", noon:en?"Noon":"ظهر", evening:en?"Evening":"عصر", night:en?"Night":"شب", flexible:en?"Flexible":"فرقی ندارد" };
  const prompts = [en?"What is your main learning goal?":"هدف اصلی‌ات از یادگیری چیه؟",en?"Which courses would you like to study?":"کدام دوره‌ها رو می‌خوای پیش ببری؟",en?"How much time do you have each day?":"روزانه چقدر زمان داری؟",en?"When is best for you?":"چه زمانی راحت‌تری؟",en?"Which skills do you want to focus on?":"روی کدوم مهارت‌ها تمرکز می‌کنی؟"];
  const skillTone = ["#e5ecff","#f1e5fb","#fce5df","#e5f6ef"];
  const skillInk = ["#4c5fb5","#7550aa","#b66d66","#2f856b"];
  const choice=(key:string,label:string,active:boolean,onClick:()=>void)=><button type="button" className="planner-choice" aria-pressed={active} onClick={()=>{ setError(""); onClick(); }} key={key}><span className="radio-dot">✓</span><span>{label}</span></button>;

  return <div className="planner-tab-content">
    <div className="pane setup-progress">
      <div className="row"><ApprovedPlannerArt name="setupAvatar" className="avatar plan-avatar"/>
        <span className="row-copy"><strong>{en?"Let’s build your plan":"بیا برنامه‌ات رو بسازیم"}</strong><small className="quiet">{en?"Five quick questions, tailored to you":"۵ سؤال کوتاه، متناسب با خودت"}</small></span>
        <ApprovedPlannerArt name="setupTarget" className="leading"/>
      </div>
      <div className="progress-label"><span>{en?"Personalize your plan":"شخصی‌سازی برنامه"}</span><span dir="ltr">{step+1} / 5</span></div>
      <div className="track"><i style={{width:`${(step+1)*20}%`}}/></div>
    </div>
    <form onSubmit={onSubmit} noValidate className="planner-tab-content">
      {error && <Notice tone="error">{error}</Notice>}
      <div className="planner-step pane" data-step={step}>
        <div className="row question-head"><ApprovedPlannerArt name={`question${step}` as keyof typeof plannerArt} className="leading"/><strong>{prompts[step]}</strong></div>
        {step===0 && <div className="option-list">{goals.map(([key,label])=>choice(key,label,goal===key,()=>setGoal(key)))}</div>}
        {step===1 && (courses.length ? <div className="option-list">{courses.map(c=>choice(c.id,en?c.title_en||c.title:c.title,courseIds.includes(c.id),()=>toggle(courseIds,setCourseIds,c.id)))}</div> : <p className="quiet">{t.coursesEmpty}</p>)}
        {step===2 && <><div className="choice-grid">{DAILY_MINUTES.map(minutes=>choice(String(minutes),`${minutes} ${en?"min":"دقیقه"}`,minutes===minutesPerDay,()=>setMinutesPerDay(minutes)))}</div>
          <p className="quiet">{en?"Study time per week: ":"حدود "} {minutesPerDay === null || days.length === 0 ? "—" : Math.round(weeklyHours*10)/10} {en?"hours":"ساعت در هفته"}{estimateWeeks?` · ${fmt(t.estimate,{weeks:estimateWeeks})}`:""}</p></>}
        {step===3 && <><div className="choice-grid">{STUDY_TIMES.map(time=>choice(time,times[time],studyTime===time,()=>setStudyTime(time)))}</div>
          <h3 className="subheading">{en?"Which days will you study?":"کدوم روزها مطالعه می‌کنی؟"}</h3>
          <div className="choice-grid">{dayOrder(locale).map(d=>choice(String(d),m.planner.day[d],days.includes(d),()=>toggle(days,setDays,d)))}</div></>}
        {step===4 && <div className="two">{TASK_CATEGORIES.map((c,index)=><button key={c} type="button" className="skill-choice" aria-pressed={categories.includes(c)} onClick={()=>{ setError(""); toggle(categories,setCategories,c); }}>
          <span className="leading" style={{background:skillTone[index],color:skillInk[index]}}><ApprovedPlannerArt name={`setup${c}` as keyof typeof plannerArt}/></span>
          <span>{m.planner.categoryLabel[c]}</span><span className="radio-dot">✓</span>
        </button>)}</div>}
      </div>
      <div className="planner-actions">{step>0 && <button type="button" className="action ghost" onClick={()=>setStep(v=>v-1)}>{en?"Back":"بازگشت"}</button>}
        <button type="submit" className="action" disabled={loading}>{loading?"…":step<4?(en?"Next":"بعدی"):t.submit}<span aria-hidden="true">{en?"→":"←"}</span></button>
      </div>
    </form>
  </div>;
}
