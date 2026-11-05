"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getLesson } from "./lessons";

export type SaveResult = { ok: boolean };

/**
 * Records progress in a lesson: the exercise reached, and on finishing (score set) the best score and the first
 * finish time. A guest, or a database without the table, gets ok: false and the page keeps it in the browser.
 */
export async function savePracticeProgress(lessonKey: string, step: number, score: number | null): Promise<SaveResult> {
  const lesson = getLesson(lessonKey);
  if (!lesson || !isSupabaseConfigured) return { ok: false };
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase
    .from("practice_progress")
    .select("step, best_score, completed_at")
    .eq("user_id", user.id)
    .eq("lesson_key", lessonKey)
    .maybeSingle();
  if (readError) return { ok: false };

  const clamped = Math.max(0, Math.min(lesson.exercises.length, Math.round(step)));
  const finished = score !== null;
  const best = finished ? Math.max(existing?.best_score ?? 0, Math.max(0, Math.min(100, Math.round(score)))) : (existing?.best_score ?? null);
  const { error } = await supabase.from("practice_progress").upsert({
    user_id: user.id,
    lesson_key: lessonKey,
    // A finished lesson starts over from the first exercise next time.
    step: finished ? 0 : clamped,
    best_score: best,
    completed_at: existing?.completed_at ?? (finished ? new Date().toISOString() : null),
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.error("[practice] save:", error.message);
    return { ok: false };
  }
  revalidatePath("/practice");
  return { ok: true };
}
