"use client";

import { motion, type PanInfo } from "motion/react";
import type { ReactNode } from "react";
import { PLANNER_TABS, type PlannerTab } from "@/lib/planner/tabs";

/** Tab links and swipeable panels always request fresh server-rendered planner data. */
export function PlannerCarousel({
  active,
  labels,
  children,
}: {
  active: PlannerTab;
  labels: Record<PlannerTab, string>;
  children: ReactNode;
}) {
  const index = PLANNER_TABS.indexOf(active);

  function go(i: number) {
    if (i < 0 || i >= PLANNER_TABS.length || i === index) return;
    const href = `/planner?tab=${PLANNER_TABS[i]}`;
    window.location.assign(href);
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -70) go(index + 1);
    else if (info.offset.x > 70) go(index - 1);
  }

  return (
    <div className="kf-planner-carousel">
      <div className="chips planner-tabs" role="tablist">
        {PLANNER_TABS.map((tab) => <a key={tab} href={`/planner?tab=${tab}`} className="chip" role="tab" aria-selected={tab === active}>{labels[tab]}</a>)}
      </div>

      <motion.div
        key={active}
        className="planner-tab-content"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.12}
        onDragEnd={onDragEnd}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        {children}
      </motion.div>
    </div>
  );
}
