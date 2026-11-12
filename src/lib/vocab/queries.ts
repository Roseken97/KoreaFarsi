import "server-only";
import { cache } from "react";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { toContent, type ReviewData, type ReviewWord } from "./types";

const SESSION = 12; // words per session
const NEW_PER_SESSION = 5; // new words mixed into one session

/**
 * The learner's vocabulary review: approved words of the lessons they finished enter their schedule (admins previewing
 * see every approved word). Returns the words due now — overdue reviews first, then a few new ones.
 */
export const getReviewData = cache(async function getReviewData(): Promise<ReviewData> {
  const empty: ReviewData = { ready: false, signedIn: false, due: [], dueCount: 0, learnedCount: 0, pool: [] };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return { ...empty, ready: true };

  const [preview, done] = await Promise.all([
    isCreator(),
    supabase.from("lesson_progress").select("lesson_id, is_done, completed_at").eq("user_id", userId),
  ]);
  const finished = (done.data ?? []).filter((r) => r.is_done || r.completed_at).map((r) => r.lesson_id as string);
  let q = admin.from("vocab_items").select("id, ko, content, lesson_id, position").eq("status", "approved");
  if (!(preview && finished.length === 0)) {
    if (finished.length === 0) return { ...empty, ready: true, signedIn: true };
    q = q.in("lesson_id", finished);
  }
  const { data: items, error } = await q;
  if (error) {
    console.error("[vocab] items:", error.message);
    return { ...empty, signedIn: true };
  }
  if (!items?.length) return { ...empty, ready: true, signedIn: true };

  const { data: reviews } = await supabase.from("vocab_reviews").select("item_id, box, due_at").eq("user_id", userId);
  const byItem = new Map((reviews ?? []).map((r) => [r.item_id as string, { box: Number(r.box), due: new Date(r.due_at as string).getTime() }]));
  const now = Date.now();

  const overdue: ReviewWord[] = [];
  const fresh: ReviewWord[] = [];
  for (const it of items) {
    const r = byItem.get(it.id as string);
    const word = { id: it.id as string, ko: it.ko as string, content: toContent(it.content), box: r?.box ?? 0, isNew: !r };
    if (!r) fresh.push(word);
    else if (r.due <= now) overdue.push(word);
  }
  overdue.sort((a, b) => (byItem.get(a.id)!.due - byItem.get(b.id)!.due));
  const due = [...overdue.slice(0, SESSION), ...fresh.slice(0, Math.max(0, Math.min(NEW_PER_SESSION, SESSION - overdue.length)))];

  return {
    ready: true,
    signedIn: true,
    due,
    dueCount: overdue.length + fresh.length,
    learnedCount: byItem.size,
    pool: items.map((it) => {
      const c = toContent(it.content);
      return { ko: it.ko as string, fa: c.fa, collocations: c.collocations.map((x) => x.ko) };
    }),
  };
});

/** How many words are waiting for review (for the planner and home badges). */
export async function getReviewDueCount(): Promise<number> {
  const d = await getReviewData();
  return d.dueCount;
}
