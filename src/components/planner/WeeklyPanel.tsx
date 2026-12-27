import { WeekOverview } from "./WeekOverview";
import { CalendarStrip, type CalendarStripItem } from "./CalendarStrip";
import { ApprovedPlannerRing } from "./ApprovedPlannerArtView";
import type { PlannerTask } from "@/lib/planner/types";
import { formatNumber, type Messages, type Locale } from "@/lib/i18n/config";

export function WeeklyPanel({ days, byDate, stripItems, m, locale }: { days: Date[]; byDate: Record<string, PlannerTask[]>; stripItems: CalendarStripItem[]; m: Messages; accent: string; locale: Locale }) {
  const all=Object.values(byDate).flat(), done=all.filter(x=>x.is_done).length;
  const pct=all.length?done/all.length*100:0, en=locale==="en";
  return <div className="planner-tab-content">
    <CalendarStrip items={stripItems}/>
    <div className="pl-ringcard"><ApprovedPlannerRing value={pct}/><div><h2>{en ? "This week" : "برنامهٔ این هفته"}</h2><p>{en ? `${formatNumber(done,locale)} of ${formatNumber(all.length,locale)} activities completed` : `${formatNumber(done,locale)} از ${formatNumber(all.length,locale)} فعالیت تکمیل شده`}</p></div></div>
    <div className="pl-week-heading"><h2 className="pl-heading">{en ? "Weekly calendar" : "تقویم هفتگی"}</h2><small>{en ? "Swipe to see other days" : "برای دیدن روزهای دیگر بکش"}</small></div>
    <WeekOverview days={days} byDate={byDate} m={m}/>
  </div>;
}
