import { TaskItem } from "@/components/planner/TaskItem";
import { CalendarStrip, type CalendarStripItem } from "./CalendarStrip";
import { ApprovedPlannerArt, ApprovedPlannerRing } from "./ApprovedPlannerArtView";
import type { PlannerTask } from "@/lib/planner/types";
import { formatNumber, type Messages, type Locale } from "@/lib/i18n/config";
import type { CSSProperties } from "react";

export function DailyPanel({ tasks, stripItems, m, locale }: { tasks: PlannerTask[]; stripItems: CalendarStripItem[]; m: Messages; accent: string; locale: Locale }) {
  const t = m.planner, en = locale === "en";
  const done = tasks.filter(x => x.is_done).length;
  const pct = tasks.length ? done / tasks.length * 100 : 0;
  const num = (n: number) => formatNumber(n, locale);
  return <div className="planner-tab-content">
    <CalendarStrip items={stripItems}/>
    <div className="pl-ringcard"><ApprovedPlannerRing value={pct}/><div><h2>{en ? "Today’s plan" : "برنامهٔ امروز"}</h2><p>{tasks.length ? (en ? `${num(done)} of ${num(tasks.length)} activities completed` : `${num(done)} از ${num(tasks.length)} فعالیت تکمیل شده`) : t.today.empty}</p></div></div>
    <div className="pl-metrics">
      <article style={{ "--mt": "#eee6fa", "--mc": "#8c6fc2" } as CSSProperties}><ApprovedPlannerArt name="activities" className="pl-metric-icon"/><span>{en ? "Today’s activities" : "فعالیت‌های امروز"}</span><strong>{num(tasks.length)}</strong></article>
      <article style={{ "--mt": "#e3f3ec", "--mc": "#559e88" } as CSSProperties}><ApprovedPlannerArt name="time" className="pl-metric-icon"/><span>{en ? "Study time" : "زمان مطالعه"}</span><strong>{num(tasks.reduce((sum, task) => sum + task.minutes,0))} <small>{en ? "min" : "دقیقه"}</small></strong></article>
    </div>
    <h2 className="pl-heading">{en ? "Today’s tasks" : "فعالیت‌های امروز"}</h2>
    {!tasks.length && <p className="pane quiet">{t.today.empty}</p>}
    {tasks.length > 0 && tasks.every(task => task.is_done) && <p className="pane quiet">{t.today.allDone}</p>}
    {tasks.length > 0 && <ul className="pl-tasks">{tasks.map(task => <TaskItem key={task.id} task={task}/>)}</ul>}
  </div>;
}
