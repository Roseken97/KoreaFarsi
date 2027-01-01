import type { Metadata } from "next";
import { ApprovedPlannerArt } from "@/components/planner/ApprovedPlannerArtView";
import "@/components/planner/approved-planner.css";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DailyPanel } from "@/components/planner/DailyPanel";
import { MonthlyPanel } from "@/components/planner/MonthlyPanel";
import { PanelErrorBoundary } from "@/components/planner/PanelErrorBoundary";
import { PlannerCarousel } from "@/components/planner/PlannerCarousel";
import { ProfileSetupPanel } from "@/components/planner/ProfileSetupPanel";
import { WeeklyPanel } from "@/components/planner/WeeklyPanel";
import { ProgressPanel } from "@/components/planner/ProgressPanel";
import type { CalendarStripItem } from "@/components/planner/CalendarStrip";
import { getPlannerSetupData } from "@/lib/courses/queries";
import { getMessages } from "@/lib/i18n/server";
import { addDays, lastNDays, plannerDay, toDateKey } from "@/lib/planner/dates";
import { ensureUpcomingTasks, getActivePlan, getMonthTasks, getPlanLearningProgress, getTasksForDate, getWeekTasks } from "@/lib/planner/queries";
import { seasonalTheme } from "@/lib/planner/season";
import { PLANNER_TABS, type PlannerTab } from "@/lib/planner/tabs";
import { getProfile } from "@/lib/profile";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";

// Planner data is user- and cookie-dependent. Never let the App Router reuse a
// stale anonymous/pre-setup render when the learner enters the page.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.planner.metaTitle };
}

function isPlannerTab(v: unknown): v is PlannerTab {
  return typeof v === "string" && (PLANNER_TABS as readonly string[]).includes(v);
}

function PanelSkeleton() {
  return <div className="h-48 animate-pulse rounded-card bg-surface shadow-soft" />;
}


/** Planner: a 4-page carousel (Profile setup, Daily, Weekly, Monthly), themed by the season/holiday on the system date. */
export default async function PlannerPage(props: PageProps<"/planner">) {
  if (isSupabaseConfigured && !(await getCurrentUser())) redirect("/auth/login?next=/planner");

  try {
    return await PlannerPageBody(props);
  } catch (err) {
    // Caught here (instead of letting it reach app/error.tsx), production doesn't
    // redact the message — this is the only way to see what's actually failing
    // before the shared data fetch even gets to a tab-specific Suspense boundary.
    console.error("[planner] page-level failure:", err);
    return (
      <div className="max-w-3xl p-4">
        <div className="rounded-card border border-dashed border-danger/40 bg-danger-soft p-5 text-sm text-danger">
          <p className="font-semibold">Planner failed to load.</p>
          <p className="mt-1">Please refresh and try again.</p>
        </div>
      </div>
    );
  }
}

async function PlannerPageBody(props: PageProps<"/planner">) {
  const sp = await props.searchParams;
  const [{ m, locale }, plan, profile] = await Promise.all([getMessages(), getActivePlan(), getProfile()]);

  const requestedTab = isPlannerTab(sp.tab) ? sp.tab : null;
  const tab: PlannerTab = !plan ? "profile" : (requestedTab ?? "daily");
  const theme = seasonalTheme();

  const labels = locale === "fa" ? { profile: "تنظیم برنامه", daily: "روزانه", weekly: "هفتگی", progress: "پیشرفت" } : m.planner.tabs;

  return (
    <div className="kf-planner animate-fade-up max-w-3xl">
      <div className="section-hero">
        <div className="section-hero-copy">
          <small lang="ko" className="subko">학습 계획</small>
          <h1 className="section-title">{locale === "en" ? "Planner" : "برنامه‌ریز"}</h1>
          <p className="quiet">{locale === "en" ? "A study plan for your real time and goals" : "برنامه‌ای متناسب با وقت و هدف واقعی تو"}</p>
        </div>
        <ApprovedPlannerArt className="hero-icon" name="hero" />
      </div>
      <PlannerCarousel active={tab} labels={labels}>
        <Suspense key={tab} fallback={<PanelSkeleton />}>
          <PanelErrorBoundary tab={tab}>
            <PlannerPanel tab={tab} plan={plan} profile={profile} sp={sp} m={m} locale={locale} accent={theme.accent} />
          </PanelErrorBoundary>
        </Suspense>
      </PlannerCarousel>
    </div>
  );
}

/**
 * Rendered inside a Suspense boundary (own render unit) wrapped by a client
 * error boundary — so a throw anywhere in here (including the data fetch)
 * is isolated to this one tab's slot instead of failing the whole response.
 */
async function PlannerPanel({
  tab,
  plan,
  profile,
  sp,
  m,
  locale,
  accent,
}: {
  tab: PlannerTab;
  plan: Awaited<ReturnType<typeof getActivePlan>>;
  profile: Awaited<ReturnType<typeof getProfile>>;
  sp: Awaited<PageProps<"/planner">["searchParams"]>;
  m: Awaited<ReturnType<typeof getMessages>>["m"];
  locale: Awaited<ReturnType<typeof getMessages>>["locale"];
  accent: string;
}) {
  if (tab === "profile" || !plan) return renderProfile(profile);
  if (tab === "daily") return renderDaily(plan, sp.day, m, locale, accent);
  if (tab === "weekly") return renderWeekly(plan, sp.week, m, accent, locale);
  return renderProgress(plan.id, m, accent, locale);
}

async function renderProfile(profile: Awaited<ReturnType<typeof getProfile>>) {
  const { courses, courseMinutes } = await getPlannerSetupData();
  return <ProfileSetupPanel profile={profile} courses={courses} courseMinutes={courseMinutes} />;
}

async function renderDaily(plan: NonNullable<Awaited<ReturnType<typeof getActivePlan>>>, dayParam: string | string[] | undefined, m: Awaited<ReturnType<typeof getMessages>>["m"], locale: Awaited<ReturnType<typeof getMessages>>["locale"], accent: string) {
  const selected = typeof dayParam === "string" && !Number.isNaN(Date.parse(dayParam)) ? new Date(dayParam) : plannerDay();
  // Keep the upcoming schedule ready before reading the selected day.
  await ensureUpcomingTasks(plan);
  const [tasks, learning] = await Promise.all([getTasksForDate(plan.id, selected), getPlanLearningProgress(plan)]);

  const stripItems: CalendarStripItem[] = lastNDays(9, addDays(selected, 4)).map((d) => ({
    key: toDateKey(d),
    label: String(d.getDate()),
    sub: d.toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US", { weekday: "short" }),
    href: `/planner?tab=daily&day=${toDateKey(d)}`,
    active: toDateKey(d) === toDateKey(selected),
  }));

  return <DailyPanel tasks={tasks} learning={learning} stripItems={stripItems} m={m} accent={accent} locale={locale} />;
}

async function renderWeekly(plan: NonNullable<Awaited<ReturnType<typeof getActivePlan>>>, weekParam: string | string[] | undefined, m: Awaited<ReturnType<typeof getMessages>>["m"], accent: string, locale: Awaited<ReturnType<typeof getMessages>>["locale"]) {
  const selected = typeof weekParam === "string" && !Number.isNaN(Date.parse(weekParam)) ? new Date(weekParam) : plannerDay();
  await ensureUpcomingTasks(plan);
  const days = Array.from({ length: 7 }, (_, i) => addDays(selected, i));
  const byDate = await getWeekTasks(plan.id, addDays(selected, 6));

  const stripItems: CalendarStripItem[] = Array.from({ length: 5 }, (_, i) => addDays(selected, (i - 2) * 7)).map((d) => ({
    key: toDateKey(d),
    label: String(d.getDate()),
    sub: d.toLocaleDateString(undefined, { month: "short" }),
    href: `/planner?tab=weekly&week=${toDateKey(d)}`,
    active: toDateKey(d) === toDateKey(selected),
  }));

  return <WeeklyPanel days={days} byDate={byDate} stripItems={stripItems} m={m} accent={accent} locale={locale} />;
}

async function renderMonthly(planId: string, monthParam: string | string[] | undefined, m: Awaited<ReturnType<typeof getMessages>>["m"], accent: string) {
  const now = new Date();
  const match = typeof monthParam === "string" ? /^(\d{4})-(\d{2})$/.exec(monthParam) : null;
  const year = match ? Number(match[1]) : now.getFullYear();
  const month = match ? Number(match[2]) - 1 : now.getMonth();
  const tasks = await getMonthTasks(planId, year, month);

  const stripItems: CalendarStripItem[] = Array.from({ length: 12 }, (_, i) => i).map((i) => ({
    key: `${year}-${i}`,
    label: new Date(year, i, 1).toLocaleDateString(undefined, { month: "short" }),
    href: `/planner?tab=monthly&month=${year}-${String(i + 1).padStart(2, "0")}`,
    active: i === month,
  }));

  return <MonthlyPanel year={year} month={month} tasks={tasks} stripItems={stripItems} m={m} accent={accent} />;
}

async function renderProgress(planId: string, m: Awaited<ReturnType<typeof getMessages>>["m"], accent: string, locale: Awaited<ReturnType<typeof getMessages>>["locale"]) {
  const now = new Date();
  const tasks = await getMonthTasks(planId, now.getFullYear(), now.getMonth());
  return <ProgressPanel tasks={tasks.filter((task) => task.task_date <= toDateKey(now))} accent={accent} m={m} locale={locale} />;
}
