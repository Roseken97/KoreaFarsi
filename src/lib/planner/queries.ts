import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { addDays, lastNDays, monthRange, toDateKey, yearRange } from "./dates";
import type { PlannerTask, StudyPlan } from "./types";

export async function getActivePlan(): Promise<StudyPlan | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data, error } = await supabase
    .from("study_plans")
    .select("id, user_id, level, minutes_per_day, days_of_week, categories, goal, target_date, course_ids, hours_per_week, is_active, created_at")
    .eq("user_id", auth.user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) console.error("[planner] getActivePlan:", error.message);
  return (data as StudyPlan | null) ?? null;
}

/**
 * Keep a rolling two-week schedule ready for the learner. The unique task key
 * makes repeated visits safe and preserves tasks already marked complete.
 */
export async function ensureUpcomingTasks(plan: StudyPlan): Promise<void> {
  if (plan.categories.length === 0 || plan.days_of_week.length === 0) return;
  const today = new Date();
  const start = toDateKey(today);
  const created = toDateKey(new Date(plan.created_at));
  const minutesPerTask = Math.max(5, Math.round(plan.minutes_per_day / plan.categories.length));
  const rows = Array.from({ length: 14 }, (_, offset) => addDays(today, offset))
    .filter((day) => plan.days_of_week.includes(day.getDay()) && toDateKey(day) >= start && toDateKey(day) >= created)
    .flatMap((day) => plan.categories.map((category) => ({
      user_id: plan.user_id,
      plan_id: plan.id,
      task_date: toDateKey(day),
      category,
      minutes: minutesPerTask,
    })));
  if (!rows.length) return;
  const supabase = await createClient();
  const { error } = await supabase.from("planner_tasks")
    .upsert(rows, { onConflict: "plan_id,task_date,category", ignoreDuplicates: true });
  if (error) console.error("[planner] ensureUpcomingTasks:", error.message);
}

export async function ensureTodayTasks(plan: StudyPlan): Promise<void> {
  await ensureUpcomingTasks(plan);
}

export type PlanLearningProgress = {
  completed: number;
  total: number;
  next: { courseSlug: string; courseTitle: string; lessonId: string; lessonTitle: string } | null;
};

/** The next unfinished lesson across the courses chosen for this plan. */
export async function getPlanLearningProgress(plan: StudyPlan): Promise<PlanLearningProgress> {
  if (!plan.course_ids.length) return { completed: 0, total: 0, next: null };
  const supabase = await createClient();
  const [{ data: courses, error: courseError }, { data: lessons, error: lessonError }, { data: units, error: unitError }] = await Promise.all([
    supabase.from("courses").select("id,slug,title,title_en").in("id", plan.course_ids),
    supabase.from("course_lessons").select("id,course_id,unit_id,title,title_en,sort_order").in("course_id", plan.course_ids),
    supabase.from("course_units").select("id,sort_order").in("course_id", plan.course_ids),
  ]);
  if (courseError || lessonError || unitError) {
    console.error("[planner] learning progress:", courseError?.message || lessonError?.message || unitError?.message);
    return { completed: 0, total: 0, next: null };
  }
  const courseById = new Map((courses ?? []).map((course) => [course.id, course]));
  const unitOrder = new Map((units ?? []).map((unit) => [unit.id, unit.sort_order]));
  const ordered = (lessons ?? []).filter((lesson) => courseById.has(lesson.course_id)).sort((a, b) =>
    plan.course_ids.indexOf(a.course_id) - plan.course_ids.indexOf(b.course_id) ||
    (unitOrder.get(a.unit_id) ?? 0) - (unitOrder.get(b.unit_id) ?? 0) ||
    a.sort_order - b.sort_order);
  if (!ordered.length) return { completed: 0, total: 0, next: null };
  const { data: progress, error: progressError } = await supabase.from("lesson_progress")
    .select("lesson_id").eq("user_id", plan.user_id).eq("is_done", true).in("lesson_id", ordered.map((lesson) => lesson.id));
  if (progressError) console.error("[planner] lesson progress:", progressError.message);
  const finished = new Set((progress ?? []).map((row) => row.lesson_id));
  const upcoming = ordered.find((lesson) => !finished.has(lesson.id));
  const course = upcoming ? courseById.get(upcoming.course_id) : null;
  return {
    completed: ordered.filter((lesson) => finished.has(lesson.id)).length,
    total: ordered.length,
    next: upcoming && course ? {
      courseSlug: course.slug,
      courseTitle: course.title,
      lessonId: upcoming.id,
      lessonTitle: upcoming.title,
    } : null,
  };
}

export async function getTasksForDate(planId: string, date: Date): Promise<PlannerTask[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("planner_tasks")
    .select("id, plan_id, task_date, category, minutes, is_done, completed_at")
    .eq("plan_id", planId)
    .eq("task_date", toDateKey(date));
  if (error) console.error("[planner] getTasksForDate:", error.message);
  return (data as PlannerTask[] | null) ?? [];
}

/** Today's tasks for the signed-in user's active plan, or [] if there's no plan / nothing scheduled today. */
export async function getTodayTasks(): Promise<{ plan: StudyPlan | null; tasks: PlannerTask[] }> {
  const plan = await getActivePlan();
  if (!plan) return { plan: null, tasks: [] };
  await ensureTodayTasks(plan);
  return { plan, tasks: await getTasksForDate(plan.id, new Date()) };
}

/** Tasks for the 7 days ending `endDate` (oldest first), for the Planner page's weekly view. */
export async function getWeekTasks(planId: string, endDate = new Date()): Promise<Record<string, PlannerTask[]>> {
  const supabase = await createClient();
  const days = lastNDays(7, endDate);
  const { data, error } = await supabase
    .from("planner_tasks")
    .select("id, plan_id, task_date, category, minutes, is_done, completed_at")
    .eq("plan_id", planId)
    .gte("task_date", toDateKey(days[0]))
    .lte("task_date", toDateKey(days[days.length - 1]));
  if (error) console.error("[planner] getWeekTasks:", error.message);

  const byDate: Record<string, PlannerTask[]> = {};
  for (const day of days) byDate[toDateKey(day)] = [];
  for (const task of (data as PlannerTask[] | null) ?? []) {
    (byDate[task.task_date] ??= []).push(task);
  }
  return byDate;
}

/** Tasks for one calendar month — there is no separate "monthly plan" row, this aggregates the same daily tasks. */
export async function getMonthTasks(planId: string, year: number, month: number): Promise<PlannerTask[]> {
  const supabase = await createClient();
  const { start, end } = monthRange(year, month);
  const { data, error } = await supabase
    .from("planner_tasks")
    .select("id, plan_id, task_date, category, minutes, is_done, completed_at")
    .eq("plan_id", planId)
    .gte("task_date", toDateKey(start))
    .lte("task_date", toDateKey(end));
  if (error) console.error("[planner] getMonthTasks:", error.message);
  return (data as PlannerTask[] | null) ?? [];
}

/** Tasks for one calendar year, for the yearly view's month-by-month breakdown. */
export async function getYearTasks(planId: string, year: number): Promise<PlannerTask[]> {
  const supabase = await createClient();
  const { start, end } = yearRange(year);
  const { data, error } = await supabase
    .from("planner_tasks")
    .select("*")
    .eq("plan_id", planId)
    .gte("task_date", toDateKey(start))
    .lte("task_date", toDateKey(end));
  if (error) console.error("[planner] getYearTasks:", error.message);
  return (data as PlannerTask[] | null) ?? [];
}

/**
 * Consecutive days up to and including today with at least one completed
 * task. Scans up to 60 days back — a plan-level record, not account-wide,
 * since Level/XP aren't wired up yet (PROJECT_CONTEXT §17, future work).
 */
export async function computeStreak(planId: string): Promise<number> {
  const supabase = await createClient();
  const since = addDays(new Date(), -60);
  const { data, error } = await supabase
    .from("planner_tasks")
    .select("task_date")
    .eq("plan_id", planId)
    .eq("is_done", true)
    .gte("task_date", toDateKey(since));
  if (error || !data) {
    if (error) console.error("[planner] computeStreak:", error.message);
    return 0;
  }

  const doneDates = new Set(data.map((r) => r.task_date as string));
  let streak = 0;
  let cursor = new Date();
  while (doneDates.has(toDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
