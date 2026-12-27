import Link from "next/link";
import type { CSSProperties } from "react";
import { ApprovedPlannerArt, ApprovedPlannerRing } from "./ApprovedPlannerArtView";
import type { PlannerTask, TaskCategory } from "@/lib/planner/types";
import { formatNumber, type Locale, type Messages } from "@/lib/i18n/config";
import { addDays,toDateKey } from "@/lib/planner/dates";

const SKILLS=[
  ["review","vocabulary","#f1e7fc","#b08adc"],
  ["practice","grammar","#e7edfc","#8a9dd9"],
  ["watch","listening","#e4f4ef","#78b8a4"],
  ["speak","conversation","#fce9e8","#dea097"]
] as const;
const pct=(tasks:PlannerTask[])=>tasks.length?Math.round(tasks.filter(x=>x.is_done).length/tasks.length*100):0;

/** Rates are actual completed scheduled activities, not invented language-proficiency scores. */
export function ProgressPanel({ tasks, m, locale }: { tasks:PlannerTask[]; accent:string; m:Messages;locale:Locale }) {
  const done=tasks.filter(x=>x.is_done).length,en=locale==="en";
  const now=new Date(),days=Array.from({length:7},(_,i)=>addDays(now,i-6));
  const num=(n:number)=>formatNumber(n,locale);
  return <div className="planner-tab-content">
    <div className="pl-ringcard"><ApprovedPlannerRing value={pct(tasks)}/><div><h2>{en ? "Your progress" : "پیشرفت تو"}</h2><p>{en ? `${num(done)} of ${num(tasks.length)} activities completed` : `${num(done)} از ${num(tasks.length)} فعالیت تکمیل شده`}</p><small>{en ? "Based on recorded activities" : "براساس فعالیت‌های ثبت‌شده"}</small></div></div>
    <section className="pl-progresscard"><h2 className="pl-heading">{en ? "Activity progress" : "پیشرفت فعالیت‌ها"}</h2>
      <div className="pl-skill-grid">{SKILLS.map(([category,art,bg,color])=>{
        const values=tasks.filter(x=>x.category===category as TaskCategory),value=pct(values);
        return <article className="pl-skill-tile" key={category} style={{"--p":value,"--sbg":bg,"--sco":color} as CSSProperties}>
          <div className="pl-skill-top"><ApprovedPlannerArt name={art} className="pl-skill-icon"/><b dir="ltr">{values.length?`${value}%`:"—"}</b></div>
          <strong>{m.planner.categoryLabel[category]}</strong><div className="pl-skillbar"><i style={{width:`${value}%`}}/></div>
        </article>;
      })}</div>
    </section>
    <section className="pl-progresscard pl-chart"><h2 className="pl-heading">{en?"Study trend":"روند مطالعه"}</h2>
      <div className="pl-trend-shell"><div className="pl-ylabels" dir="ltr"><span>100%</span><span>50%</span><span>0%</span></div>
      <div className="pl-trend-plot"><div className="pl-gridlines"><i/><i/><i/></div><div className="pl-trend-bars">{days.map(day=>{
        const key=toDateKey(day), values=tasks.filter(t=>t.task_date===key), value=pct(values);
        return <div className="pl-trend-day" key={key}><div className="pl-trend-column"><i style={{height:`${value}%`}}><span dir="ltr">{value}%</span></i></div><small>{m.planner.day[day.getDay()].slice(0,1)}</small></div>;
      })}</div></div></div>
    </section>
    <Link href="/account/achievements" className="pl-achievements-link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4h8v6c0 3-2 5-4 5s-4-2-4-5zM8 6H5v2c0 3 2 4 3 4m8-6h3v2c0 3-2 4-3 4M12 15v4m-4 1h8"/></svg><span>{en?"My achievements":"دستاوردهای من"}</span><span className="achv-arrow">‹</span></Link>
  </div>;
}
