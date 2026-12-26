import type { Metadata } from "next";
import Image from "next/image";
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
import { PageHeader } from "@/components/shell/PageHeader";
import { getPlannerSetupData } from "@/lib/courses/queries";
import { getMessages } from "@/lib/i18n/server";
import { addDays, lastNDays, toDateKey } from "@/lib/planner/dates";
import { getActivePlan, getMonthTasks, getTasksForDate, getWeekTasks } from "@/lib/planner/queries";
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
    <div className="animate-fade-up max-w-3xl">
      <PageHeader />
      <div className="mb-4 flex min-h-32 items-center justify-between overflow-hidden rounded-hero bg-gradient-to-l from-[#f7e4f2] via-[#f2e7fb] to-[#fce9e8] p-4 shadow-soft">
        <div className="relative z-10 min-w-0 flex-1">
          <p lang="ko" dir="ltr" className="text-[10px] font-semibold text-violet">학습 계획</p>
          <h1 className="mt-1 font-display text-xl font-extrabold text-ink">{locale === "en" ? "Planner" : "برنامه‌ریز"}</h1>
          <p className="mt-1 text-[12px] leading-5 text-ink-soft">{locale === "en" ? "A study plan for your real time and goals" : "برنامه‌ای متناسب با وقت و هدف واقعی تو"}</p>
        </div>
        <Image src="/planner/approved-calendar.svg" alt="" width={130} height={105} className="-ms-1 w-[130px] shrink-0" />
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
  if (tab === "daily") return renderDaily(plan.id, sp.day, m, locale, accent);
  if (tab === "weekly") return renderWeekly(plan.id, sp.week, m, accent);
  return renderProgress(plan.id, m, accent);
}

async function renderProfile(profile: Awaited<ReturnType<typeof getProfile>>) {
  const { courses, courseMinutes } = await getPlannerSetupData();
  return <ProfileSetupPanel profile={profile} courses={courses} courseMinutes={courseMinutes} />;
}

async function renderDaily(planId: string, dayParam: string | string[] | undefined, m: Awaited<ReturnType<typeof getMessages>>["m"], locale: Awaited<ReturnType<typeof getMessages>>["locale"], accent: string) {
  const selected = typeof dayParam === "string" && !Number.isNaN(Date.parse(dayParam)) ? new Date(dayParam) : new Date();
  const tasks = await getTasksForDate(planId, selected);

  const stripItems: CalendarStripItem[] = lastNDays(9, addDays(selected, 4)).map((d) => ({
    key: toDateKey(d),
    label: String(d.getDate()),
    sub: d.toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US", { weekday: "short" }),
    href: `/planner?tab=daily&day=${toDateKey(d)}`,
    active: toDateKey(d) === toDateKey(selected),
  }));

  return <DailyPanel tasks={tasks} stripItems={stripItems} m={m} accent={accent} />;
}

async function renderWeekly(planId: string, weekParam: string | string[] | undefined, m: Awaited<ReturnType<typeof getMessages>>["m"], accent: string) {
  const selected = typeof weekParam === "string" && !Number.isNaN(Date.parse(weekParam)) ? new Date(weekParam) : new Date();
  const byDate = await getWeekTasks(planId, selected);
  const days = lastNDays(7, selected);

  const stripItems: CalendarStripItem[] = Array.from({ length: 5 }, (_, i) => addDays(selected, (i - 2) * 7)).map((d) => ({
    key: toDateKey(d),
    label: String(d.getDate()),
    sub: d.toLocaleDateString(undefined, { month: "short" }),
    href: `/planner?tab=weekly&week=${toDateKey(d)}`,
    active: toDateKey(d) === toDateKey(selected),
  }));

  return <WeeklyPanel days={days} byDate={byDate} stripItems={stripItems} m={m} accent={accent} />;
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

async function renderProgress(planId: string, _m: Awaited<ReturnType<typeof getMessages>>["m"], accent: string) {
  const now = new Date();
  const tasks = await getMonthTasks(planId, now.getFullYear(), now.getMonth());
  return <ProgressPanel tasks={tasks} accent={accent} />;
}
