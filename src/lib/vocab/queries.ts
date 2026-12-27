import "server-only";
import { cache } from "react";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { toContent, type HubData, type ReviewData, type ReviewMode, type ReviewWord, type SessionData, type VocabContent, type WordListItem } from "./types";

const SESSION = 12; // words per session
const NEW_PER_SESSION = 5; // new words mixed into a daily session

type Review = { box: number; due: number; correct: number; wrong: number; self: number | null; starred: boolean };
type Learner = {
  ready: boolean;
  signedIn: boolean;
  words: (ReviewWord & { review: Review | null })[];
};

/**
 * Every approved word this learner can review — the words of the lessons they finished (admins previewing get all
 * approved words) — with where each one is in their schedule.
 */
const loadLearner = cache(async function loadLearner(): Promise<Learner> {
  const none: Learner = { ready: false, signedIn: false, words: [] };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return none;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return { ...none, ready: true };

  const [preview, done] = await Promise.all([isCreator(), supabase.from("lesson_progress").select("lesson_id, is_done, completed_at").eq("user_id", userId)]);
  const finished = (done.data ?? []).filter((r) => r.is_done || r.completed_at).map((r) => r.lesson_id as string);
  let q = admin.from("vocab_items").select("id, ko, content, lesson_id, course_id, position").eq("status", "approved");
  if (!(preview && finished.length === 0)) {
    if (finished.length === 0) return { ready: true, signedIn: true, words: [] };
    q = q.in("lesson_id", finished);
  }
  const { data: items, error } = await q.order("position", { ascending: true });
  if (error) {
    console.error("[vocab] items:", error.message);
    return { ...none, signedIn: true };
  }
  if (!items?.length) return { ready: true, signedIn: true, words: [] };

  const lessonIds = [...new Set(items.map((i) => i.lesson_id as string))];
  const courseIds = [...new Set(items.map((i) => i.course_id as string))];
  const [ls, cs, rv] = await Promise.all([
    admin.from("course_lessons").select("id, title").in("id", lessonIds),
    admin.from("courses").select("id, title").in("id", courseIds),
    supabase.from("vocab_reviews").select("*").eq("user_id", userId),
  ]);
  const lesson = new Map((ls.data ?? []).map((l) => [l.id as string, l.title as string]));
  const course = new Map((cs.data ?? []).map((c) => [c.id as string, c.title as string]));
  const byItem = new Map(
    (rv.data ?? []).map((r) => [
      r.item_id as string,
      { box: Number(r.box), due: new Date(r.due_at as string).getTime(), correct: Number(r.correct), wrong: Number(r.wrong), self: r.self_level === null ? null : Number(r.self_level), starred: r.starred === true } as Review,
    ]),
  );
  return {
    ready: true,
    signedIn: true,
    words: items.map((it) => {
      const r = byItem.get(it.id as string) ?? null;
      return {
        id: it.id as string,
        ko: it.ko as string,
        content: toContent(it.content),
        box: r?.box ?? 0,
        isNew: !r,
        starred: r?.starred ?? false,
        lesson: lesson.get(it.lesson_id as string) ?? "",
        course: course.get(it.course_id as string) ?? "",
        review: r,
      };
    }),
  };
});

const isHard = (r: Review | null) => !!r && (r.wrong > r.correct || r.self === 0 || (r.box === 0 && r.wrong > 0));
const clean = (x: ReviewWord & { review: Review | null }): ReviewWord => ({ id: x.id, ko: x.ko, content: x.content, box: x.box, isNew: x.isNew, starred: x.starred, lesson: x.lesson, course: x.course });

/** Numbers for the review home: progress and the four entry points. */
export async function getVocabHub(): Promise<HubData> {
  const l = await loadLearner();
  const now = Date.now();
  const w = l.words;
  return {
    ready: l.ready,
    signedIn: l.signedIn,
    total: w.length,
    mastered: w.filter((x) => (x.review?.box ?? 0) >= 3).length,
    due: w.filter((x) => !x.review || x.review.due <= now).length,
    scheduled: w.filter((x) => x.review && x.review.due > now).length,
    hard: w.filter((x) => isHard(x.review)).length,
    saved: w.filter((x) => x.review?.starred).length,
  };
}

/** The words of one review session: today's (overdue first, then a few new), the hard ones, the starred ones, a mix, or one word. */
export async function getVocabSession(mode: ReviewMode, wordId?: string | null): Promise<SessionData> {
  const l = await loadLearner();
  const now = Date.now();
  const pool = l.words.map((x) => ({ ko: x.ko, fa: x.content.fa, collocations: x.content.collocations.map((c) => c.ko) }));
  let words: (ReviewWord & { review: Review | null })[] = [];
  if (mode === "word") words = l.words.filter((x) => x.id === wordId);
  else if (mode === "hard") words = l.words.filter((x) => isHard(x.review)).slice(0, SESSION);
  else if (mode === "saved") words = l.words.filter((x) => x.review?.starred).slice(0, SESSION);
  else if (mode === "all") words = [...l.words].sort(() => Math.random() - 0.5).slice(0, SESSION);
  else {
    const overdue = l.words.filter((x) => x.review && x.review.due <= now).sort((a, b) => a.review!.due - b.review!.due);
    const fresh = l.words.filter((x) => !x.review);
    words = [...overdue.slice(0, SESSION), ...fresh.slice(0, Math.max(0, Math.min(NEW_PER_SESSION, SESSION - overdue.length)))];
  }
  return { ready: l.ready, signedIn: l.signedIn, mode, words: words.map(clean), pool };
}

/** All of the learner's words, for the word list. */
export async function getVocabWords(): Promise<{ ready: boolean; signedIn: boolean; words: WordListItem[] }> {
  const l = await loadLearner();
  return {
    ready: l.ready,
    signedIn: l.signedIn,
    words: l.words.map((x) => ({ id: x.id, ko: x.ko, fa: x.content.fa, pronunciation: x.content.pronunciation, pos: x.content.pos, level: x.content.level, box: x.box, starred: x.starred, isNew: x.isNew, lesson: x.lesson, course: x.course })),
  };
}

/** One word with everything about it (meaning, collocations, examples), if the learner can see it. */
export async function getVocabWord(id: string): Promise<(ReviewWord & { content: VocabContent }) | null> {
  const l = await loadLearner();
  const w = l.words.find((x) => x.id === id);
  return w ? clean(w) : null;
}

/** Old single entry point, kept for the home/planner card. */
export const getReviewData = cache(async function getReviewData(): Promise<ReviewData> {
  const [hub, s] = await Promise.all([getVocabHub(), getVocabSession("today")]);
  return { ready: hub.ready, signedIn: hub.signedIn, due: s.words, dueCount: hub.due, learnedCount: hub.total, pool: s.pool };
});
