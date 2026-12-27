"use client";

import { motion } from "motion/react";
import { useState, useTransition } from "react";
import { toggleTask } from "@/lib/planner/actions";
import type { PlannerTask } from "@/lib/planner/types";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { playSound } from "@/lib/ui/sound";
import { ApprovedPlannerArt } from "./ApprovedPlannerArtView";
import { approvedTaskTone } from "./approvedPlannerTones";

export function TaskItem({ task }: { task: PlannerTask }) {
  const { m } = useI18n();
  const [done, setDone] = useState(task.is_done);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !done;
    setDone(next); // optimistic — reverted below if the write fails
    if (next) playSound("success");
    startTransition(async () => {
      const result = await toggleTask(task.id, next).catch(() => ({ ok: false }) as const);
      if (!result.ok) setDone(!next);
    });
  }

  return (
    <li>
      <motion.button
        data-sound="off"
        onClick={toggle}
        disabled={pending}
        aria-pressed={done}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        className="pl-task disabled:opacity-70"
        style={approvedTaskTone[task.category]}
      >
        <ApprovedPlannerArt name={task.category === "speak" ? "conversation" : task.category} className="pl-task-icon"/>
        <b>{m.planner.categoryLabel[task.category]}</b>
        <small>{fmt(m.planner.today.minutes, {n:task.minutes})}</small>
        <span className="pl-check">✓</span>
      </motion.button>
    </li>
  );
}
