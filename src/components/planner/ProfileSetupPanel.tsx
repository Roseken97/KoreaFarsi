"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { CheckCircleIcon, ChevronIcon, TargetIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { savePlan } from "@/lib/planner/actions";
import { TASK_CATEGORIES, type PlanLevel, type TaskCategory } from "@/lib/planner/types";
import type { Course } from "@/lib/courses/types";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { Profile } from "@/lib/profile";
import { CATEGORY_ICON } from "./categoryIcons";
import { dayOrder } from "./dayOrder";

const DAILY_MINUTES = [5, 10, 15, 30, 45, 60];
const GOALS = ["base", "conversation", "media", "topik", "study-work", "balanced"] as const;
const STUDY_TIMES = ["morning", "noon", "evening", "night", "flexible"] as const;

/** Planner carousel page 1: profile header + the 5 questions that compute the plan's pace (sketch request). */
export function ProfileSetupPanel({
  profile,
  courses,
  courseMinutes,
}: {
  profile: Profile | null;
  courses: Course[];
  courseMinutes: Record<string, number>;
}) {
  const { m, locale } = useI18n();
  const t = m.planner.setup;
  const router = useRouter();

  const level: PlanLevel = "all";
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [minutesPerDay, setMinutesPerDay] = useState(30);
  const [studyTime, setStudyTime] = useState<(typeof STUDY_TIMES)[number]>("flexible");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [categories, setCategories] = useState<TaskCategory[]>([...TASK_CATEGORIES]);
  const [goal, setGoal] = useState("balanced");
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggle<T>(list: T[], setList: (v: T[]) => void, value: T) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  const totalMinutes = useMemo(() => courseIds.reduce((sum, id) => sum + (courseMinutes[id] ?? 0), 0), [courseIds, courseMinutes]);
  const weeklyHours = (minutesPerDay * days.length) / 60;
  const estimateWeeks = totalMinutes > 0 && weeklyHours > 0 ? Math.max(1, Math.ceil(totalMinutes / (weeklyHours * 60))) : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (step < 5) {
      setStep((current) => current + 1);
      return;
    }
    if (courseIds.length === 0) return setError(t.errors.noCourses);
    if (days.length === 0 || categories.length === 0) return setError(t.errors.invalid);
    setError("");
    setLoading(true);
    const result = await savePlan({ level, courseIds, hoursPerWeek: weeklyHours, daysOfWeek: days, categories, goal: `${goal}|${studyTime}` });
    setLoading(false);
    if (!result.ok) return setError(t.errors.generic);
    router.push("/planner?tab=daily");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5 rounded-hero bg-cream/60 p-1 pb-28">
      <div className="relative min-h-52 overflow-hidden rounded-hero bg-gradient-to-br from-violet-soft via-surface to-indigo-soft p-5 shadow-soft">
        <div className="absolute -end-8 -top-10 size-32 rounded-full bg-white/45 blur-2xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <Avatar name={profile?.name} email={profile?.user.email} avatarKey={profile?.avatarKey} size={56} className="shadow-soft" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-semibold">{profile?.name ?? profile?.user.email ?? "—"}</p>
            <p className="mt-0.5 text-sm text-ink-soft">{t.title}</p>
          </div>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface/80 text-violet-deep shadow-soft" aria-hidden="true">
            <TargetIcon width={20} height={20} />
          </span>
        </div>
        <div className="relative mt-5 flex items-center justify-between text-xs font-semibold text-ink-soft">
          <span>{locale === "en" ? "Personalize your plan" : "برنامه‌ات را شخصی‌سازی کن"}</span>
          <span>{step + 1}/6</span>
        </div>
        <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-white/70">
          <div className="h-full rounded-full bg-violet transition-all" style={{ width: `${((step + 1) / 6) * 100}%` }} />
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}

        {/* Q1 */}
        <fieldset className={`${step === 0 ? "" : "hidden"} rounded-hero border border-line/70 bg-white/55 p-5 shadow-soft backdrop-blur-sm`}>
          <div className="mb-4 flex items-center gap-2 text-[17px] font-bold leading-8 text-ink"><span className="grid size-9 place-items-center rounded-full bg-violet-soft text-lg text-violet-deep">◎</span>هدف اصلی‌ات از یادگیری چیست؟</div>
          <div className="grid gap-2">
            {([
              ["conversation", "مکالمه روزمره"], ["topik", "آزمون TOPIK (I / II)"], ["travel", "سفر به کره"], ["study-work", "تحصیل و کار"], ["balanced", "تسلط کلی زبان"],
            ] as const).map(([value, label]) => {
              const active = goal === value;
              return <button key={value} type="button" onClick={() => setGoal(value)} aria-pressed={active} className={`flex min-h-14 items-center gap-3 rounded-field border px-4 text-start text-[15px] font-semibold transition ${active ? "border-violet bg-violet-soft text-ink shadow-[0_8px_18px_-12px_rgb(76_95_181/0.8)]" : "border-line/70 bg-cream/60 text-ink-soft hover:bg-surface"}`}><span className={`grid size-7 place-items-center rounded-full border-2 ${active ? "border-violet bg-violet text-white" : "border-line bg-surface text-transparent"}`}>✓</span><span>{label}</span></button>;
            })}
          </div>
        </fieldset>

        {/* Q2 */}
        <fieldset className={`${step === 1 ? "" : "hidden"} rounded-hero border border-line/70 bg-white/55 p-5 shadow-soft backdrop-blur-sm`}>
          <div className="mb-4 flex items-center gap-2 text-[16px] font-bold leading-7 text-ink"><span className="grid size-7 place-items-center rounded-full bg-gold-soft text-xs text-gold-deep">۲</span>{t.coursesLabel}</div>
          {courses.length === 0 ? (
            <p className="text-sm text-ink-faint">{t.coursesEmpty}</p>
          ) : (
            <div className="grid gap-2">
              {courses.map((c) => {
                const active = courseIds.includes(c.id);
                const title = locale === "en" ? c.title_en || c.title : c.title;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggle(courseIds, setCourseIds, c.id)}
                    aria-pressed={active}
                    className={`flex items-center gap-3 rounded-field border px-3.5 py-3.5 text-start transition ${
                      active ? "border-violet bg-violet-soft" : "border-line/70 bg-white/40 hover:border-violet/40 hover:bg-white/70"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink" dir="auto">
                      {title}
                    </span>
                    {active && <CheckCircleIcon width={18} height={18} className="shrink-0 text-teal-deep" />}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>

        {/* Q3: realistic daily capacity */}
        <fieldset className={`${step === 2 ? "" : "hidden"} rounded-hero border border-line/70 bg-white/55 p-5 shadow-soft backdrop-blur-sm`}>
          <div className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-7 place-items-center rounded-full bg-indigo-soft text-xs text-indigo-deep">۳</span>روزانه چقدر زمان داری؟</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DAILY_MINUTES.map((minutes) => (
              <motion.button
                key={minutes}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setMinutesPerDay(minutes)}
                aria-pressed={minutesPerDay === minutes}
                className={`rounded-field border px-2 py-3 text-sm font-semibold transition ${
                  minutesPerDay === minutes ? "border-violet bg-violet text-white" : "border-line/70 bg-white/40 text-ink-soft hover:bg-white/70 hover:border-violet/40 hover:text-ink"
                }`}
              >
                {minutes} دقیقه
              </motion.button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-soft">حدود {Math.round(weeklyHours * 10) / 10} ساعت در هفته{estimateWeeks ? ` · ${fmt(t.estimate, { weeks: estimateWeeks })}` : ""}</p>
        </fieldset>

        {/* Q4: preferred time */}
        <fieldset className={`${step === 3 ? "" : "hidden"} rounded-hero border border-line/70 bg-white/55 p-5 shadow-soft backdrop-blur-sm`}>
          <div className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-8 place-items-center rounded-full bg-sage-soft text-teal-deep"><TargetIcon width={16} height={16} /></span>چه زمانی راحت‌تری؟</div>
          <div className="mb-3 grid grid-cols-3 gap-2">
            {STUDY_TIMES.map((time) => <button key={time} type="button" onClick={() => setStudyTime(time)} aria-pressed={studyTime === time} className={`rounded-field border px-2 py-2 text-xs font-semibold ${studyTime === time ? "border-violet bg-violet-soft text-violet-deep shadow-[0_8px_18px_-12px_rgb(76_95_181/0.75)]" : "border-line/70 bg-white/40 text-ink-soft hover:bg-white/70"}`}>{({ morning: "صبح", noon: "ظهر", evening: "عصر", night: "شب", flexible: "فرقی ندارد" } as const)[time]}</button>)}
          </div>
          <div className="mt-5 rounded-hero border border-line/60 bg-white/35 p-4"><p className="mb-4 mt-5 text-[16px] font-bold leading-8 text-ink">کدام روزها را مطالعه می‌کنی؟</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {dayOrder(locale).map((d) => (
              <motion.button
                key={d}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => toggle(days, setDays, d)}
                aria-pressed={days.includes(d)}
                className={`grid min-h-12 place-items-center rounded-field border px-2 text-center text-sm font-semibold leading-6 transition ${
                  days.includes(d) ? "border-violet bg-violet-soft text-violet-deep shadow-[0_8px_18px_-12px_rgb(76_95_181/0.75)]" : "border-line/70 bg-white/40 text-ink-faint hover:bg-white/70 hover:border-teal/40"
                }`}
              >
                {m.planner.day[d]}
              </motion.button>
            ))}
          </div></div>
        </fieldset>

        {/* Q5 */}
        <fieldset className={`${step === 4 ? "" : "hidden"} rounded-hero border border-line/70 bg-white/55 p-5 shadow-soft backdrop-blur-sm`}>
          <div className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-8 place-items-center rounded-full bg-clay-soft text-clay-deep"><TargetIcon width={16} height={16} /></span>هدف اصلی‌ات چیست؟</div>
          <div className="mb-3 grid gap-2">
            {GOALS.map((value) => <button key={value} type="button" onClick={() => setGoal(value)} aria-pressed={goal === value} className={`rounded-field border px-2 py-2.5 text-xs font-semibold ${goal === value ? "border-violet bg-violet text-white" : "border-line/70 bg-white/40 text-ink-soft hover:bg-white/70"}`}>{({ base: "پایه و هانگول", conversation: "مکالمه", media: "فیلم و موسیقی", topik: "آزمون TOPIK", "study-work": "تحصیل و کار", balanced: "پیشرفت متعادل" } as const)[value]}</button>)}
          </div>
        </fieldset>

        <fieldset className={`${step === 5 ? "" : "hidden"} rounded-hero border border-line/70 bg-white/55 p-5 shadow-soft backdrop-blur-sm`}>
          <div className="mb-4 flex items-center gap-2 text-[16px] font-bold leading-7 text-ink"><span className="grid size-8 place-items-center rounded-full bg-violet-soft text-violet-deep"><TargetIcon width={16} height={16} /></span>کدام مهارت‌ها را بیشتر می‌خواهی تمرین کنی؟</div>
          <div className="rounded-hero border border-line/60 bg-white/35 p-4"><p className="mb-4 text-[16px] font-bold leading-8 text-ink">کدام مهارت‌ها را بیشتر می‌خواهی تمرین کنی؟</p>
          <div className="grid grid-cols-2 gap-2">
            {TASK_CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICON[c];
              const active = categories.includes(c);
              return (
                <motion.button
                  key={c}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => toggle(categories, setCategories, c)}
                  aria-pressed={active}
                  className={`flex min-h-14 items-center justify-center gap-2 rounded-field border px-3 py-2 transition ${
                    active ? "border-violet bg-violet-soft text-violet-deep shadow-[0_8px_18px_-12px_rgb(76_95_181/0.75)]" : "border-line/70 bg-white/40 text-ink-faint hover:bg-white/70 hover:border-teal/40"
                  }`}
                >
                  <Icon width={17} height={17} />
                  <span className="text-xs font-medium">{m.planner.categoryLabel[c]}</span>
                  {active && <CheckCircleIcon width={13} height={13} />}
                </motion.button>
              );
            })}
          </div></div>

        </fieldset>

        <div className={`${step === 4 ? "" : "hidden"} rounded-card border border-line/70 bg-surface p-4 shadow-soft`}>
          <Field label={t.goalLabel} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder={t.goalPlaceholder} />
        </div>

        <div className="sticky bottom-24 z-10 mt-1 flex items-center gap-2 rounded-hero border border-line/70 bg-white/80 p-2 shadow-soft backdrop-blur-md">
          {step > 0 && <Button type="button" variant="ghost" onClick={() => setStep((current) => current - 1)} className="h-12 rounded-full! border border-line/70 bg-white/60 px-5 text-ink-soft shadow-soft hover:bg-white">بازگشت</Button>}
          <Button type="submit" loading={loading} className="h-11 flex-1 rounded-full! bg-violet px-5 text-sm shadow-[0_12px_24px_-14px_rgb(76_95_181/0.9)]">
            {step < 4 ? "بعدی" : t.submit}
            {!loading && <ChevronIcon width={18} height={18} className="rotate-180" />}
          </Button>
        </div>
      </form>
    </div>
  );
}
