import { toDateKey } from "@/lib/planner/dates";
import type { PlannerTask } from "@/lib/planner/types";
import type { Messages } from "@/lib/i18n/config";
import { approvedTaskTone } from "./approvedPlannerTones";

const HOURS=["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00","19:00","20:00"];

/** Real plan slots and the exact approved scrollable hourly timetable. */
export function WeekOverview({days,byDate,m}:{days:Date[];byDate:Record<string,PlannerTask[]>;m:Messages}){
  return <div className="pl-week-scroll"><div className="pl-week-grid">
    <div className="pl-week-time"><div className="pl-week-head"/>{HOURS.map(hour=><span key={hour} dir="ltr">{hour}</span>)}</div>
    {days.map(day=>{
      const key=toDateKey(day), tasks=byDate[key]??[];
      return <div key={key} className="pl-week-col" data-today={key===toDateKey(new Date())}>
        <div className="pl-week-head"><span>{m.planner.day[day.getDay()]}</span><b>{day.getDate()}</b></div>
        {HOURS.map((hour,i)=><div className="pl-hour" key={hour}>{tasks.slice(i,i+1).map(task=><div key={task.id} className="pl-week-task" style={approvedTaskTone[task.category]} aria-label={m.planner.categoryLabel[task.category]}>
          <span dir="auto">{task.task_title ? `${m.planner.categoryLabel[task.category]}: ${task.task_title}` : m.planner.categoryLabel[task.category]}</span><small>{m.planner.today.minutes.replace("{n}",String(task.minutes))}</small>
        </div>)}</div>)}
        {tasks.slice(HOURS.length).map(task=><div className="pl-hour" key={task.id}><div className="pl-week-task" style={approvedTaskTone[task.category]}><span>{m.planner.categoryLabel[task.category]}</span><small>{m.planner.today.minutes.replace("{n}",String(task.minutes))}</small></div></div>)}
      </div>;
    })}
  </div></div>;
}
