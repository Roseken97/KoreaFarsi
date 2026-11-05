"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type SaveResult = { ok: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Records how far the learner got in a lesson card's exercises; when `score` is set the run is finished: the best
 * score is kept and the lesson card is marked done (which unlocks the next card). A guest, or a database without
 * the practice_progress table (migration 0039), gets ok: false for the step and the player keeps it in the browser;
 * marking the lesson done still happens for a signed-in learner.
 */
export async function savePracticeProgress(lessonId: string, courseSlug: string, step: number, score: number | null): Promise<SaveResult> {
  if (!UUID.test(lessonId) || !isSupabaseConfigured) return { ok: false };
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const finished = score !== null;

  if (finished) {
    const { error } = await supabase
      .from("lesson_progress")
      .upsert({ user_id: user.id, lesson_id: lessonId, is_done: true, completed_at: new Date().toISOString() }, { onConflict: "user_id,lesson_id" });
    if (error) console.error("[practice] mark done:", error.message);
  }

  const { data: existing, error: readError } = await supabase
    .from("practice_progress")
    .select("best_score, completed_at")
    .eq("user_id", user.id)
    .eq("lesson_key", lessonId)
    .maybeSingle();
  let ok = !readError;
  if (ok) {
    const { error } = await supabase.from("practice_progress").upsert({
      user_id: user.id,
      lesson_key: lessonId,
      // A finished run starts over from the first exercise next time.
      step: finished ? 0 : Math.max(0, Math.min(100, Math.round(step))),
      best_score: finished ? Math.max(existing?.best_score ?? 0, Math.max(0, Math.min(100, Math.round(score)))) : (existing?.best_score ?? null),
      completed_at: existing?.completed_at ?? (finished ? new Date().toISOString() : null),
      updated_at: new Date().toISOString(),
    });
    if (error) console.error("[practice] save:", error.message);
    ok = !error;
  }
  if (finished) revalidatePath(`/courses/${courseSlug}`, "layout");
  return { ok };
}

/** Where the learner left a lesson card's exercises (the exercise to resume at), and whether the account stores it. */
export async function getPracticeStep(lessonId: string): Promise<{ stored: boolean; step: number }> {
  if (!UUID.test(lessonId) || !isSupabaseConfigured) return { stored: false, step: 0 };
  const user = await getCurrentUser();
  if (!user) return { stored: false, step: 0 };
  const supabase = await createClient();
  const { data, error } = await supabase.from("practice_progress").select("step").eq("user_id", user.id).eq("lesson_key", lessonId).maybeSingle();
  if (error) return { stored: false, step: 0 };
  return { stored: true, step: data?.step ?? 0 };
}
