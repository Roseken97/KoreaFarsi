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
import { PLAN_LEVELS, TASK_CATEGORIES, type PlanLevel, type TaskCategory } from "@/lib/planner/types";
import type { Course } from "@/lib/courses/types";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { Profile } from "@/lib/profile";
import { CATEGORY_ICON } from "./categoryIcons";
import { dayOrder } from "./dayOrder";

const HOUR_OPTIONS = [2, 3, 5, 7, 10, 14, 20];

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

  const [level, setLevel] = useState<PlanLevel>("all");
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [hours, setHours] = useState(5);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [categories, setCategories] = useState<TaskCategory[]>([...TASK_CATEGORIES]);
  const [goal, setGoal] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggle<T>(list: T[], setList: (v: T[]) => void, value: T) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  const totalMinutes = useMemo(() => courseIds.reduce((sum, id) => sum + (courseMinutes[id] ?? 0), 0), [courseIds, courseMinutes]);
  const estimateWeeks = totalMinutes > 0 ? Math.max(1, Math.ceil(totalMinutes / (hours * 60))) : null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (courseIds.length === 0) return setError(t.errors.noCourses);
    if (days.length === 0 || categories.length === 0) return setError(t.errors.invalid);
    setError("");
    setLoading(true);
    const result = await savePlan({ level, courseIds, hoursPerWeek: hours, daysOfWeek: days, categories, goal });
    setLoading(false);
    if (!result.ok) return setError(t.errors.generic);
    router.push("/planner?tab=daily");
    router.refresh();
  }

  const completed = [level !== "all", courseIds.length > 0, hours > 0, days.length > 0, categories.length > 0].filter(Boolean).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="relative overflow-hidden rounded-card bg-gradient-to-br from-violet-soft via-surface to-gold-soft p-5 shadow-soft">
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
          <span>{completed}/5</span>
        </div>
        <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-white/70">
          <div className="h-full rounded-full bg-violet transition-all" style={{ width: `${(completed / 5) * 100}%` }} />
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}

        {/* Q1 */}
        <fieldset className="rounded-card border border-line/70 bg-surface p-4 shadow-soft">
          <legend className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-7 place-items-center rounded-full bg-violet-soft text-xs text-violet-deep">۱</span>{t.levelLabel}</legend>
          <div className="grid grid-cols-2 gap-2">
            {PLAN_LEVELS.map((l) => (
              <motion.button
                key={l}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setLevel(l)}
                aria-pressed={level === l}
                className={`rounded-field border px-3 py-3 text-sm font-semibold transition ${
                  level === l ? "border-violet bg-violet text-white shadow-[0_8px_18px_-10px_rgb(76_95_181/0.8)]" : "border-line bg-cream text-ink-soft hover:border-violet/40 hover:text-ink"
                }`}
              >
                {m.bookstore.levels[l]}
              </motion.button>
            ))}
          </div>
        </fieldset>

        {/* Q2 */}
        <fieldset className="rounded-card border border-line/70 bg-surface p-4 shadow-soft">
          <legend className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-7 place-items-center rounded-full bg-gold-soft text-xs text-gold-deep">۲</span>{t.coursesLabel}</legend>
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
                      active ? "border-teal bg-sage-soft" : "border-line bg-cream hover:border-teal/50"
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

        {/* Q3 */}
        <fieldset className="rounded-card border border-line/70 bg-surface p-4 shadow-soft">
          <legend className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-7 place-items-center rounded-full bg-indigo-soft text-xs text-indigo-deep">۳</span>{t.hoursLabel}</legend>
          <div className="grid grid-cols-4 gap-2">
            {HOUR_OPTIONS.map((h) => (
              <motion.button
                key={h}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setHours(h)}
                aria-pressed={hours === h}
                className={`rounded-field border px-2 py-3 text-sm font-semibold transition ${
                  hours === h ? "border-violet bg-violet text-white" : "border-line bg-cream text-ink-soft hover:border-violet/40 hover:text-ink"
                }`}
              >
                {h}h
              </motion.button>
            ))}
          </div>
          {estimateWeeks && <p className="mt-2 text-xs text-ink-soft">{fmt(t.estimate, { weeks: estimateWeeks })}</p>}
        </fieldset>

        {/* Q4 */}
        <fieldset className="rounded-card border border-line/70 bg-surface p-4 shadow-soft">
          <legend className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-7 place-items-center rounded-full bg-sage-soft text-xs text-teal-deep">۴</span>{t.daysLabel}</legend>
          <div className="grid grid-cols-4 gap-2">
            {dayOrder(locale).map((d) => (
              <motion.button
                key={d}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => toggle(days, setDays, d)}
                aria-pressed={days.includes(d)}
                className={`grid min-h-11 rounded-field border px-2 text-sm font-semibold transition ${
                  days.includes(d) ? "border-teal bg-sage-soft text-teal-deep" : "border-line bg-cream text-ink-faint hover:border-teal/40"
                }`}
              >
                {m.planner.day[d]}
              </motion.button>
            ))}
          </div>
        </fieldset>

        {/* Q5 */}
        <fieldset className="rounded-card border border-line/70 bg-surface p-4 shadow-soft">
          <legend className="mb-3 flex items-center gap-2 text-[15px] font-bold text-ink"><span className="grid size-7 place-items-center rounded-full bg-clay-soft text-xs text-clay-deep">۵</span>{t.categoriesLabel}</legend>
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
                  className={`flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-field border px-3 py-3 transition ${
                    active ? "border-teal bg-sage-soft text-teal-deep" : "border-line bg-cream text-ink-faint hover:border-teal/40"
                  }`}
                >
                  <Icon width={20} height={20} />
                  <span className="text-xs font-medium">{m.planner.categoryLabel[c]}</span>
                  {active && <CheckCircleIcon width={14} height={14} />}
                </motion.button>
              );
            })}
          </div>
        </fieldset>

        <div className="rounded-card border border-line/70 bg-surface p-4 shadow-soft">
          <Field label={t.goalLabel} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder={t.goalPlaceholder} />
        </div>

        <Button type="submit" loading={loading} className="mt-1 h-14 rounded-full! bg-ink shadow-lift">
          {t.submit}
          {!loading && <ChevronIcon width={18} height={18} className="rotate-180" />}
        </Button>
      </form>
    </div>
  );
}
