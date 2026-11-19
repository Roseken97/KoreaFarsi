"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getLessonWithCourse } from "@/lib/courses/queries";
import { isLessonUnlocked } from "@/lib/courses/types";
import type { Stage } from "./staged";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const stageKey = (lessonId: string, stage: Stage) => `${lessonId}:s${stage}`;

export type StageScores = { stored: boolean; best: [number | null, number | null, number | null] };

/** Best score of each stage of a practice card for the signed-in learner. */
export async function getStageScores(lessonId: string): Promise<StageScores> {
  const empty: StageScores = { stored: false, best: [null, null, null] };
  if (!UUID.test(lessonId) || !isSupabaseConfigured) return empty;
  const user = await getCurrentUser();
  if (!user) return empty;
  const supabase = await createClient();
  const keys = ([1, 2, 3] as Stage[]).map((s) => stageKey(lessonId, s));
  const { data, error } = await supabase.from("practice_progress").select("lesson_key, best_score").eq("user_id", user.id).in("lesson_key", keys);
  if (error) return empty;
  const by = new Map((data ?? []).map((r) => [r.lesson_key as string, r.best_score as number | null]));
  return { stored: true, best: [by.get(keys[0]) ?? null, by.get(keys[1]) ?? null, by.get(keys[2]) ?? null] };
}

/** The learner's mistakes per letter/syllable (for weighting the next run). */
export async function getWeakItems(): Promise<Record<string, number>> {
  if (!isSupabaseConfigured) return {};
  const user = await getCurrentUser();
  if (!user) return {};
  const supabase = await createClient();
  const { data, error } = await supabase.from("practice_item_stats").select("item, seen, wrong").eq("user_id", user.id).gt("wrong", 0).limit(200);
  if (error) return {};
  // Recent accuracy matters more than totals: a letter missed 2 of 3 times weighs more than 2 of 40.
  return Object.fromEntries((data ?? []).map((r) => [r.item as string, Math.round((4 * (r.wrong as number)) / Math.max(1, r.seen as number) + Math.min(2, (r.wrong as number) / 3))]));
}

/**
 * Saves a finished stage: its best score, the per-item results, and — when stage 3 is passed — marks the lesson card
 * done (which unlocks the next card). Checks again that the learner may open the card.
 */
export async function saveStageResult(input: { courseSlug: string; lessonId: string; stage: Stage; score: number; items: { item: string; wrong: boolean }[] }): Promise<{ ok: boolean }> {
  const { courseSlug, lessonId, stage } = input;
  if (!UUID.test(lessonId) || ![1, 2, 3].includes(stage) || !isSupabaseConfigured) return { ok: false };
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const found = await getLessonWithCourse(courseSlug, lessonId);
  if (!found) return { ok: false };
  const { outline, lesson } = found;
  if (!outline.hasAccess || !(outline.preview || isLessonUnlocked(outline.units, outline.progress, lessonId)) || !lesson.practiceSet) return { ok: false };

  const supabase = await createClient();
  const score = Math.max(0, Math.min(100, Math.round(input.score)));
  const key = stageKey(lessonId, stage);
  const now = new Date().toISOString();
  const { data: existing } = await supabase.from("practice_progress").select("best_score, completed_at").eq("user_id", user.id).eq("lesson_key", key).maybeSingle();
  const { error } = await supabase.from("practice_progress").upsert({
    user_id: user.id,
    lesson_key: key,
    step: 0,
    best_score: Math.max(existing?.best_score ?? 0, score),
    completed_at: existing?.completed_at ?? now,
    updated_at: now,
  });
  if (error) console.error("[practice] stage save:", error.message);

  // Per-item stats: one read, one upsert.
  const tally = new Map<string, { seen: number; wrong: number }>();
  for (const { item, wrong } of input.items.slice(0, 200)) {
    if (typeof item !== "string" || !item || item.length > 8) continue;
    const t = tally.get(item) ?? { seen: 0, wrong: 0 };
    t.seen += 1;
    if (wrong) t.wrong += 1;
    tally.set(item, t);
  }
  if (tally.size) {
    const { data: old } = await supabase.from("practice_item_stats").select("item, seen, wrong").eq("user_id", user.id).in("item", [...tally.keys()]);
    const prev = new Map((old ?? []).map((r) => [r.item as string, r as { seen: number; wrong: number }]));
    const rows = [...tally].map(([item, t]) => {
      const p = prev.get(item);
      // Right answers slowly pay back old mistakes, so a letter that's been learnt stops coming back so often.
      const wrong = Math.max(0, (p?.wrong ?? 0) + t.wrong - (t.wrong ? 0 : t.seen > 0 ? 1 : 0));
      return { user_id: user.id, item, seen: (p?.seen ?? 0) + t.seen, wrong, updated_at: now };
    });
    const { error: e2 } = await supabase.from("practice_item_stats").upsert(rows);
    if (e2) console.error("[practice] item stats:", e2.message);
  }

  if (stage === 3 && score >= lesson.practiceSet.pass) {
    const { error: e3 } = await supabase.from("lesson_progress").upsert({ user_id: user.id, lesson_id: lessonId, is_done: true, completed_at: now }, { onConflict: "user_id,lesson_id" });
    if (e3) console.error("[practice] mark done:", e3.message);
    revalidatePath(`/courses/${courseSlug}`, "layout");
  }
  return { ok: !error };
}
