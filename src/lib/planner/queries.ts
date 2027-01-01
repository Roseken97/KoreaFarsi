import "server-only";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { addDays, lastNDays, monthRange, plannerDay, toDateKey, yearRange } from "./dates";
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

type LessonCard = {
  id: string; course_id: string; unit_id: string; title: string; title_en: string | null;
  sort_order: number; kind: string | null; duration_minutes: number | null;
  video_path: string | null; parts: { file_path?: string | null }[] | null;
  exercises: unknown[] | null; practice_set: unknown;
  practice_modes: { smart?: boolean; manual?: boolean } | null;
};

const hasPractice = (card: LessonCard) =>
  (card.practice_modes?.smart !== false && !!card.practice_set) ||
  (card.practice_modes?.manual !== false && Array.isArray(card.exercises) && card.exercises.length > 0);
const hasVideo = (card: LessonCard) =>
  !!card.video_path || (card.parts ?? []).some((part) => /\\.(mp4|mov|webm|m4v)$/i.test(part.file_path ?? ""));

/** Read only entitled, selected courses before examining private lesson-content flags. */
async function planCards(plan: StudyPlan) {
  const supabase = await createClient();
  const [{ data: courses, error: courseError }, { data: library, error: libraryError }] = await Promise.all([
    supabase.from("courses").select("id,slug,title,title_en,product_id,level").in("id", plan.course_ids),
    supabase.from("user_library").select("product_id").eq("user_id", plan.user_id),
  ]);
  if (courseError || libraryError) {
    console.error("[planner] plan cards:", courseError?.message || libraryError?.message);
    return null;
  }
  const owned = new Set((library ?? []).map((item) => item.product_id));
  const allowed = (courses ?? []).filter((course) => !course.product_id || owned.has(course.product_id));
  if (!allowed.length) return { cards: [] as LessonCard[], courses: allowed };
  const admin = supabaseAdmin();
  if (!admin) return null;
  const [{ data: lessons, error: lessonError }, { data: units, error: unitError }] = await Promise.all([
    admin.from("course_lessons").select("id,course_id,unit_id,title,title_en,sort_order,kind,duration_minutes,video_path,parts,exercises,practice_set,practice_modes").in("course_id", allowed.map((course) => course.id)),
    admin.from("course_units").select("id,sort_order").in("course_id", allowed.map((course) => course.id)),
  ]);
  if (lessonError || unitError) {
    console.error("[planner] lesson cards:", lessonError?.message || unitError?.message);
    return null;
  }
  const unitOrder = new Map((units ?? []).map((unit) => [unit.id, unit.sort_order]));
  const cards = ((lessons ?? []) as LessonCard[])
    .filter((card) => card.kind !== "practice" || hasPractice(card))
    .sort((a, b) => plan.course_ids.indexOf(a.course_id) - plan.course_ids.indexOf(b.course_id) ||
      (unitOrder.get(a.unit_id) ?? 0) - (unitOrder.get(b.unit_id) ?? 0) || a.sort_order - b.sort_order);
  return { cards, courses: allowed };
}

/**
 * Build a rolling schedule from real course cards. Completed lessons are
 * removed from the queue, while finished daily activities retain their IDs.
 * A practice card is scheduled only when it has an enabled exercise.
 */
export async function ensureUpcomingTasks(plan: StudyPlan, horizon = 14): Promise<void> {
  const catalog = await planCards(plan);
  if (!catalog) return;
  const supabase = await createClient();
  const today = plannerDay();
  const start = toDateKey(today);
  const created = toDateKey(plannerDay(new Date(plan.created_at)));
  const days = Array.from({ length: horizon }, (_, offset) => addDays(today, offset))
    .filter((day) => plan.days_of_week.includes(day.getDay()) && toDateKey(day) >= start && toDateKey(day) >= created);
  if (!days.length) return;
  if (!catalog.cards.length) return;
  const { data: progress, error: progressError } = await supabase.from("lesson_progress")
    .select("lesson_id").eq("user_id", plan.user_id).eq("is_done", true)
    .in("lesson_id", catalog.cards.map((card) => card.id));
  if (progressError) { console.error("[planner] schedule progress:", progressError.message); return; }
  const finished = new Set((progress ?? []).map((row) => row.lesson_id));
  const queue = catalog.cards.filter((card) => !finished.has(card.id));
  const { data: existing, error: existingError } = await supabase.from("planner_tasks")
    .select("id,task_date,category,is_done").eq("plan_id", plan.id)
    .gte("task_date", start).lte("task_date", toDateKey(addDays(today, horizon - 1)));
  if (existingError) { console.error("[planner] existing tasks:", existingError.message); return; }
  const doneKeys = new Set((existing ?? []).filter((task) => task.is_done).map((task) => `${task.task_date}:${task.category}`));
  const byId = new Map(catalog.courses.map((course) => [course.id, course]));
  const rows: { user_id: string; plan_id: string; task_date: string; category: string; minutes: number; lesson_id: string; activity_kind: string; task_title: string; task_href: string }[] = [];
  let cursor = 0;
  for (const day of days) {
    const date = toDateKey(day);
    let remaining = plan.minutes_per_day;
    let slot = 0;
    while (cursor < queue.length && slot < 2) {
      const card = queue[cursor];
      const course = byId.get(card.course_id);
      if (!course) { cursor++; continue; }
      const practice = card.kind === "practice";
      const category = practice ? "practice" : "watch";
      if (doneKeys.has(`${date}:${category}`)) {
        // A completed slot is already part of this day; keep the next card for tomorrow.
        if (slot === 0) break;
        cursor++;
        continue;
      }
      const minutes = Math.min(Math.max(5, card.duration_minutes || (practice ? 10 : 15)), Math.max(5, remaining));
      if (slot > 0 && (remaining < minutes || !practice)) break;
      rows.push({
        user_id: plan.user_id, plan_id: plan.id, task_date: date, category, minutes,
        lesson_id: card.id, activity_kind: practice ? "practice" : hasVideo(card) ? "watch" : "study",
        task_title: card.title,
        task_href: `/courses/${course.slug}/lessons/${card.id}${practice ? "/practice" : ""}`,
      });
      remaining -= minutes;
      cursor++;
      slot++;
      if (practice) break;
      if (queue[cursor]?.kind === "practice") continue;
      const focus = ["speaking", "pronunciation"].includes(card.kind ?? "") || /advanced|intermediate|پیشرفته|متوسط/i.test(course.level ?? "") ? "speak" : "review";
      if (remaining >= 5 && plan.categories.includes(focus) && !doneKeys.has(`${date}:${focus}`)) {
        rows.push({
          user_id: plan.user_id, plan_id: plan.id, task_date: date, category: focus,
          minutes: remaining, lesson_id: card.id, activity_kind: focus,
          task_title: card.title,
          task_href: `/courses/${course.slug}/lessons/${card.id}`,
        });
      }
      break;
    }
  }
  const pendingIds = (existing ?? []).filter((task) => !task.is_done).map((task) => task.id);
  if (pendingIds.length) {
    const { error } = await supabase.from("planner_tasks").delete().eq("plan_id", plan.id).in("id", pendingIds);
    if (error) { console.error("[planner] replace tasks:", error.message); return; }
  }
  if (rows.length) {
    const { error } = await supabase.from("planner_tasks")
      .upsert(rows, { onConflict: "plan_id,task_date,category", ignoreDuplicates: true });
    if (error) console.error("[planner] schedule tasks:", error.message);
  }
}

export async function ensureTodayTasks(plan: StudyPlan): Promise<void> {
  await ensureUpcomingTasks(plan, 1);
}

export type PlanLearningProgress = {
  completed: number;
  total: number;
  next: { courseSlug: string; courseTitle: string; lessonId: string; lessonTitle: string } | null;
};

/** The next actionable course card, following the selected course and unit order. */
export async function getPlanLearningProgress(plan: StudyPlan): Promise<PlanLearningProgress> {
  const catalog = await planCards(plan);
  if (!catalog || !catalog.cards.length) return { completed: 0, total: 0, next: null };
  const supabase = await createClient();
  const { data: progress, error } = await supabase.from("lesson_progress")
    .select("lesson_id").eq("user_id", plan.user_id).eq("is_done", true)
    .in("lesson_id", catalog.cards.map((card) => card.id));
  if (error) console.error("[planner] learning progress:", error.message);
  const finished = new Set((progress ?? []).map((row) => row.lesson_id));
  const upcoming = catalog.cards.find((card) => !finished.has(card.id));
  const course = upcoming ? catalog.courses.find((item) => item.id === upcoming.course_id) : null;
  return {
    completed: catalog.cards.filter((card) => finished.has(card.id)).length,
    total: catalog.cards.length,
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
    .select("id, plan_id, task_date, category, minutes, is_done, completed_at, lesson_id, activity_kind, task_title, task_href")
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
  return { plan, tasks: await getTasksForDate(plan.id, plannerDay()) };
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
