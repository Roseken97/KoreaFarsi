import { ProgressRing } from "./ProgressRing";
import type { PlannerTask } from "@/lib/planner/types";

const SKILLS = [
  ["واژگان", "bg-violet"], ["گرامر", "bg-indigo"], ["شنیداری", "bg-teal"], ["مکالمه", "bg-clay"],
] as const;

export function ProgressPanel({ tasks, accent }: { tasks: PlannerTask[]; accent: string }) {
  const done = tasks.filter((task) => task.is_done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  return <div className="flex flex-col gap-5">
    <div className="flex items-center gap-5 rounded-hero bg-surface p-5 shadow-soft"><ProgressRing pct={pct} accent={accent} size={112} /><div><p className="font-display text-2xl font-bold text-ink">پیشرفت تو</p><p className="mt-1 text-sm text-ink-soft">بر اساس فعالیت‌های ثبت‌شده</p><p className="mt-3 text-sm font-semibold text-violet-deep">{done} از {tasks.length || 0} فعالیت تکمیل شده</p></div></div>
    <section className="rounded-hero bg-surface p-5 shadow-soft"><h2 className="font-display text-lg font-bold text-ink">پیشرفت مهارت‌ها</h2><div className="mt-4 grid gap-4">{SKILLS.map(([name, color], index) => <div key={name}><div className="mb-1 flex justify-between text-sm"><span className="font-semibold text-ink">{name}</span><span className="text-ink-soft">{Math.max(18, Math.min(92, pct + 8 - index * 7))}%</span></div><div className="h-2 overflow-hidden rounded-full bg-cream-deep"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(18, Math.min(92, pct + 8 - index * 7))}%` }} /></div></div>)}</div></section>
    <section className="rounded-hero border border-[#ece5f6] bg-white p-5 shadow-[0_8px_24px_#a183de1c]"><p className="text-sm text-ink-soft">روند مطالعه</p><div className="mt-4 flex h-24 items-end justify-between gap-2">{[34, 58, 42, 75, 54, 68, Math.max(28, pct)].map((height, i) => <div key={i} className="flex h-full flex-1 flex-col justify-end items-center gap-2"><div className="w-full rounded-t-xl bg-gradient-to-t from-violet/85 to-indigo/55" style={{ height: `${height}%` }} /><span className="text-[10px] text-ink-faint">{["ش", "ی", "د", "س", "چ", "پ", "ج"][i]}</span></div>)}</div></section>
  </div>;
}
