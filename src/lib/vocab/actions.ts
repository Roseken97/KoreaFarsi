"use server";

import { createClient } from "@/lib/supabase/server";
import { BOX_DAYS } from "./types";

/**
 * Stores one word's review: the answers it got in the session and the learner's own judgement
 * (0 recognise · 1 know the meaning · 2 use in a sentence · 3 use in conversation) set when it comes back.
 */
export async function saveReviewResult(itemId: string, correct: number, wrong: number, selfLevel: number): Promise<boolean> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data: old } = await supabase.from("vocab_reviews").select("box, correct, wrong").eq("user_id", auth.user.id).eq("item_id", itemId).maybeSingle();
  const box = Number(old?.box ?? 0);
  const self = Math.max(0, Math.min(3, Math.round(selfLevel)));
  // Mostly wrong, or "I only recognise it": start again soon. All right and usable: move up. Otherwise stay.
  let next = box;
  if (wrong > correct || self === 0) next = Math.max(0, box - 1);
  else if (wrong === 0 && self >= 2) next = Math.min(BOX_DAYS.length - 1, box + 1);
  else if (wrong === 0) next = Math.min(BOX_DAYS.length - 1, Math.max(box, 1));
  const days = next === 0 ? 0 : BOX_DAYS[next];
  const due = new Date(Date.now() + (days === 0 ? 10 * 60 * 1000 : days * 86_400_000));
  const { error } = await supabase.from("vocab_reviews").upsert({
    user_id: auth.user.id,
    item_id: itemId,
    box: next,
    due_at: due.toISOString(),
    correct: Number(old?.correct ?? 0) + correct,
    wrong: Number(old?.wrong ?? 0) + wrong,
    self_level: self,
    last_reviewed_at: new Date().toISOString(),
  });
  return !error;
}

/** Star / unstar a word ("saved words"). */
export async function setVocabStar(itemId: string, on: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data: old } = await supabase.from("vocab_reviews").select("item_id").eq("user_id", auth.user.id).eq("item_id", itemId).maybeSingle();
  const { error } = old
    ? await supabase.from("vocab_reviews").update({ starred: on }).eq("user_id", auth.user.id).eq("item_id", itemId)
    : await supabase.from("vocab_reviews").insert({ user_id: auth.user.id, item_id: itemId, starred: on, box: 0, due_at: new Date().toISOString() });
  return !error;
}
