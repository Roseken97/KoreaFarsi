import { toDateKey } from "@/lib/planner/dates";
import type { PlannerTask } from "@/lib/planner/types";
import type { Messages } from "@/lib/i18n/config";
import { CATEGORY_ICON, CATEGORY_COLOR } from "./categoryIcons";

const HOURS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"];
const DAY_TINTS = ["bg-[#fff0e7]", "bg-[#f0eaff]", "bg-[#e6f7f2]", "bg-[#fff1f6]", "bg-[#e9f1ff]", "bg-[#fff5e3]", "bg-[#ecf5f8]"];
const DAY_BODY_TINTS = ["bg-[#fff0e7]/30", "bg-[#f0eaff]/30", "bg-[#e6f7f2]/30", "bg-[#fff1f6]/30", "bg-[#e9f1ff]/30", "bg-[#fff5e3]/30", "bg-[#ecf5f8]/30"];

/** Seven day timeline with compact activity cards, matching the planner specification. */
export function WeekOverview({ days, byDate, m }: { days: Date[]; byDate: Record<string, PlannerTask[]>; m: Messages }) {
  return (
    <section className="overflow-hidden rounded-card border border-line/70 bg-surface shadow-soft">
      <div className="overflow-x-auto">
        <div className="min-w-[720px] p-3">
          <div className="grid grid-cols-[52px_repeat(7,minmax(86px,1fr))] border-b border-line/70">
            <span />
            {days.map((day, index) => {
              const key = toDateKey(day);
              const today = key === toDateKey(new Date());
              return <div key={key} className={`rounded-t-2xl border-s border-line/60 px-2 py-2 text-center ${DAY_TINTS[index]} ${today ? "text-violet-deep" : "text-ink-soft"}`}><p className="text-xs font-semibold">{m.planner.day[day.getDay()]}</p><p className={`mx-auto mt-1 grid size-8 place-items-center rounded-full text-sm font-bold ${today ? "bg-violet text-white shadow-soft" : "bg-white/80 text-ink"}`}>{day.getDate()}</p></div>;
            })}
          </div>
          <div className="grid grid-cols-[52px_repeat(7,minmax(86px,1fr))]">
            <div className="flex flex-col">{HOURS.map((hour) => <span key={hour} className="h-16 border-b border-line/50 pt-1 text-[10px] text-ink-faint">{hour}</span>)}</div>
            {days.map((day, index) => {
              const tasks = byDate[toDateKey(day)] ?? [];
              return <div key={toDateKey(day)} className={`relative border-s border-line/60 ${DAY_BODY_TINTS[index]}`}>
                {HOURS.map((hour) => <div key={hour} className="h-16 border-b border-line/50" />)}
                <div className="absolute inset-x-1 top-0">{tasks.map((task, index) => { const Icon = CATEGORY_ICON[task.category]; const color = CATEGORY_COLOR[task.category]; return <div key={task.id} className={`absolute inset-x-0.5 min-h-12 rounded-xl border border-white/80 bg-violet-soft p-1.5 shadow-sm ${task.is_done ? "opacity-55" : ""}`} style={{ top: Math.min(index * 64, (HOURS.length - 2) * 64) }}><div className={`flex items-center gap-1 text-[10px] font-bold ${color.text}`}><Icon width={13} height={13} /><span className="truncate">{m.planner.categoryLabel[task.category]}</span></div><p className="mt-0.5 text-[10px] text-ink-soft">{task.minutes} دقیقه</p></div>; })}</div>
              </div>;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
