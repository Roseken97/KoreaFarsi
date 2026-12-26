import type { CSSProperties } from "react";
import type { TaskCategory } from "@/lib/planner/types";
export const approvedTaskTone: Record<TaskCategory, CSSProperties> = {
  watch: { "--mt": "#e8e4fa", "--mc": "#8768bd" } as CSSProperties,
  review: { "--mt": "#e4f2ee", "--mc": "#559d87" } as CSSProperties,
  practice: { "--mt": "#fde8de", "--mc": "#c78065" } as CSSProperties,
  speak: { "--mt": "#e7edfc", "--mc": "#8a9dd9" } as CSSProperties,
};
