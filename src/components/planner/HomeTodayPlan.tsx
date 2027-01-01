"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { CheckIcon } from "@/components/icons";
import { toggleTask } from "@/lib/planner/actions";
import type { PlannerTask } from "@/lib/planner/types";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { CATEGORY_ICON } from "./categoryIcons";
import { approvedTaskTone } from "./approvedPlannerTones";

export function HomeTodayPlan({ tasks }: { tasks: PlannerTask[] }) {
  const { m, locale } = useI18n();
  const en = locale === "en";
  const num = (n: number) => formatNumber(n, locale);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  const [items, updateItem] = useOptimistic(
    tasks,
    (current, change: { id: string; done: boolean }) =>
      current.map(t =>
        t.id === change.id ? { ...t, is_done: change.done } : t
      )
  );

  const completed = items.filter(t => t.is_done).length;
  const remaining = items.filter(t => !t.is_done);
  const minutes = remaining.reduce((n, t) => n + t.minutes, 0);
  const pct = items.length
    ? Math.round(completed / items.length * 100)
    : 0;

  function markDone(task: PlannerTask) {
    if (pending) return;
    setError(false);
    startTransition(async () => {
      updateItem({ id: task.id, done: true });
      const result = await toggleTask(task.id, true)
        .catch(() => ({ ok: false }));
      if (!result.ok) setError(true);
    });
  }

  return (
    <div className="kf-today-plan">
      <div className="kf-today-summary">
        <strong>
          {en
            ? `${num(completed)} of ${num(items.length)} completed`
            : `${num(completed)} از ${num(items.length)} فعالیت انجام شد`}
        </strong>
        <span>
          {en
            ? `${num(minutes)} min left`
            : `${num(minutes)} دقیقه باقی‌مانده`}
        </span>
      </div>

      <div className="kf-today-progress"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={en ? "Daily progress" : "پیشرفت امروز"}>
        <span style={{ width: `${pct}%` }} />
      </div>

      {remaining.length ? (
        <>
          <div className="kf-today-label">
            {en ? "Next activities" : "فعالیت‌های بعدی"}
          </div>
          <ul className="kf-today-list">
            {remaining.slice(0, 2).map((task) => {
              const Icon = CATEGORY_ICON[task.category];
              const action =
                task.activity_kind === "watch"
                  ? (en ? "Watch lesson" : "تماشای درس")
                  : task.activity_kind === "study"
                  ? (en ? "Study lesson" : "مطالعهٔ درس")
                  : task.activity_kind === "practice"
                  ? (en ? "Practice" : "تمرین")
                  : m.planner.categoryLabel[task.category];

              const href = task.task_href?.startsWith("/") &&
                !task.task_href.startsWith("//")
                ? task.task_href : "/planner";

              return (
                <li key={task.id} className="kf-today-task"
                  style={approvedTaskTone[task.category]}>
                  <Link href={href} className="kf-today-task-link">
                    <span className="kf-today-task-icon">
                      <Icon width={19} height={19} />
                    </span>
                    <span className="kf-today-task-copy">
                      <b dir="auto">{task.task_title || action}</b>
                      <small>
                        {action} · {num(task.minutes)}
                        {" "}{en ? "min" : "دقیقه"}
                      </small>
                    </span>
                    <span className="kf-today-chevron" aria-hidden="true">
                      ›
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="kf-today-check"
                    onClick={() => markDone(task)}
                    disabled={pending}
                    aria-label={en ? "Mark complete" : "ثبت انجام فعالیت"}
                  >
                    <span><CheckIcon width={14} height={14} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="kf-today-complete">
          {m.planner.today.allDone}
        </p>
      )}

      {error && (
        <p role="alert" className="kf-today-error">
          {en ? "Could not save. Try again." : "ثبت فعالیت انجام نشد. دوباره تلاش کن."}
        </p>
      )}
    </div>
  );
}
