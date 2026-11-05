import "server-only";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { ProgressMap } from "./progress-types";

/**
 * The signed-in learner's practice progress. `stored` is false for guests, and when the practice_progress table
 * doesn't exist yet (migration 0039 not run): the page then keeps progress in the browser instead.
 */
export async function getPracticeProgress(): Promise<{ stored: boolean; progress: ProgressMap }> {
  if (!isSupabaseConfigured) return { stored: false, progress: {} };
  const user = await getCurrentUser();
  if (!user) return { stored: false, progress: {} };
  const supabase = await createClient();
  const { data, error } = await supabase.from("practice_progress").select("lesson_key, step, best_score, completed_at").eq("user_id", user.id);
  if (error) {
    console.error("[practice] progress:", error.message);
    return { stored: false, progress: {} };
  }
  const progress: ProgressMap = {};
  for (const row of data ?? []) progress[row.lesson_key] = { step: row.step, best: row.best_score, done: Boolean(row.completed_at) };
  return { stored: true, progress };
}
