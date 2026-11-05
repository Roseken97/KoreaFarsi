/** One lesson's progress: the exercise reached, the best finished score (0–100), whether it was ever finished. */
export type LessonProgress = { step: number; best: number | null; done: boolean };
export type ProgressMap = Record<string, LessonProgress>;

/** Combines two progress records for the same lesson, keeping the furthest step, best score and any finish. */
export function mergeProgress(a: LessonProgress | undefined, b: LessonProgress | undefined): LessonProgress | undefined {
  if (!a) return b;
  if (!b) return a;
  const best = a.best === null ? b.best : b.best === null ? a.best : Math.max(a.best, b.best);
  return { step: Math.max(a.step, b.step), best, done: a.done || b.done };
}
