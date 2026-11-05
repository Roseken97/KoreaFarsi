"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { usePracticeProgress } from "@/lib/practice/client";
import { getLesson, trackLessons } from "@/lib/practice/lessons";
import type { ProgressMap } from "@/lib/practice/progress-types";
import { lessonStatuses } from "./PracticeHub";
import { Player } from "./Player";

const noop = () => () => {};

/** Opens the player only for a lesson that's unlocked (with this browser's progress counted too); otherwise back to its cover. */
export function PlayGate({ lessonKey, stored, progress: serverProgress }: { lessonKey: string; stored: boolean; progress: ProgressMap }) {
  const router = useRouter();
  // This browser's saved progress is only readable after hydration; decide about the lock only then.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const progress = usePracticeProgress(serverProgress);
  const lesson = getLesson(lessonKey)!;
  const open = lessonStatuses(trackLessons(lesson.track), progress).find((s) => s.lesson.key === lessonKey)?.open ?? false;

  useEffect(() => {
    if (hydrated && !open) router.replace(`/practice/${lessonKey}`);
  }, [hydrated, open, lessonKey, router]);

  if (!hydrated || !open) return null;
  return <Player lessonKey={lessonKey} startStep={progress[lessonKey]?.step ?? 0} stored={stored} />;
}
