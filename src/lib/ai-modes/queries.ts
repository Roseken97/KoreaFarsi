import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Done, GrammarData, GrammarExample, GrammarLevel, GrammarPoint, GrammarQuiz, ListenData, ListenQuestion, SpeakData, SpeakPrompt, ConversationHub, DialogueLine, KoFa, Speaker } from "./types";
import { courseFiles } from "@/lib/media/store";

async function who() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

async function progress(kind: "listen" | "speak" | "grammar", ids: string[]): Promise<Done> {
  const { supabase, userId } = await who();
  if (!userId || !ids.length) return {};
  const { data } = await supabase.from("ai_practice_progress").select("item_id, done, score").eq("user_id", userId).eq("kind", kind).in("item_id", ids);
  return Object.fromEntries((data ?? []).map((r) => [r.item_id as string, { done: !!r.done, score: r.score === null ? null : Number(r.score) }]));
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x)) : []);

/** The chosen (or first) listening lesson with its questions. Empty until migration 0054. */
export async function getListenData(lessonId?: string | null): Promise<ListenData> {
  const empty: ListenData = { ready: false, lesson: null, lessons: [], done: {}, signedIn: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const { userId } = await who();
  const { data: rows, error } = await admin.from("listen_lessons").select("id, lesson_no, title, title_fa, subtitle_fa, poster_url, banner_url, duration_seconds").eq("is_available", true).order("sort_order", { ascending: true }).order("lesson_no", { ascending: true });
  if (error) return { ...empty, signedIn: !!userId };
  const lessons = (rows ?? []).map((l) => ({ id: l.id as string, lesson_no: Number(l.lesson_no), title: l.title as string, title_fa: l.title_fa as string | null }));
  const row = rows?.find((l) => l.id === lessonId) ?? rows?.[0];
  if (!row) return { ready: true, lesson: null, lessons, done: {}, signedIn: !!userId };
  const { data: qs } = await admin.from("listen_questions").select("id, position, question_fa, question_ko, options, answer, explanation_fa, start_s, end_s").eq("lesson_id", row.id).order("position", { ascending: true });
  const questions: ListenQuestion[] = (qs ?? []).map((q) => ({ id: q.id as string, position: Number(q.position), question_fa: q.question_fa as string, question_ko: q.question_ko as string | null, options: strings(q.options), answer: Number(q.answer), explanation_fa: q.explanation_fa as string | null, start: Number(q.start_s), end: Number(q.end_s) }));
  return {
    ready: true,
    lesson: { id: row.id as string, lesson_no: Number(row.lesson_no), title: row.title as string, title_fa: row.title_fa as string | null, subtitle_fa: row.subtitle_fa as string | null, poster_url: row.poster_url as string | null, banner_url: row.banner_url as string | null, duration_seconds: row.duration_seconds === null ? null : Number(row.duration_seconds), questions },
    lessons,
    done: await progress("listen", questions.map((q) => q.id)),
    signedIn: !!userId,
  };
}

export async function getSpeakData(topicId?: string | null): Promise<SpeakData> {
  const empty: SpeakData = { ready: false, topic: null, topics: [], done: {}, signedIn: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const { userId } = await who();
  const { data: rows, error } = await admin.from("speak_topics").select("id, topic_no, title, title_fa, subtitle_fa, banner_url").eq("is_available", true).order("sort_order", { ascending: true }).order("topic_no", { ascending: true });
  if (error) return { ...empty, signedIn: !!userId };
  const topics = (rows ?? []).map((t) => ({ id: t.id as string, topic_no: Number(t.topic_no), title: t.title as string, title_fa: t.title_fa as string | null }));
  const found = rows?.find((t) => t.id === topicId) ?? rows?.[0];
  if (!found) return { ready: true, topic: null, topics, done: {}, signedIn: !!userId };
  // The conversation columns (0060) are read separately so the page still works before that migration runs.
  const { data: extra } = await admin.from("speak_topics").select("video_path, poster_url, speakers, dialogue, keywords, phrases").eq("id", found.id).maybeSingle();
  let video_url: string | null = null;
  if (extra?.video_path) video_url = (await courseFiles(admin).createSignedUrl(extra.video_path as string, 60 * 60 * 6)).data?.signedUrl ?? null;
  const row = { ...found, video_url, poster_url: (extra?.poster_url as string | null) ?? null, speakers: list<Speaker>(extra?.speakers), dialogue: list<DialogueLine>(extra?.dialogue), keywords: list<KoFa>(extra?.keywords), phrases: list<KoFa>(extra?.phrases) };
  const { data: ps } = await admin.from("speak_prompts").select("id, position, prompt_fa, prompt_ko, sample_ko, romanization, sample_fa").eq("topic_id", row.id).order("position", { ascending: true });
  const prompts: SpeakPrompt[] = (ps ?? []).map((p) => ({ id: p.id as string, position: Number(p.position), prompt_fa: p.prompt_fa as string, prompt_ko: p.prompt_ko as string | null, sample_ko: p.sample_ko as string, romanization: p.romanization as string | null, sample_fa: p.sample_fa as string | null }));
  return {
    ready: true,
    topic: { id: row.id as string, topic_no: Number(row.topic_no), title: row.title as string, title_fa: row.title_fa as string | null, subtitle_fa: row.subtitle_fa as string | null, banner_url: row.banner_url as string | null, prompts, video_url: row.video_url, poster_url: row.poster_url, speakers: row.speakers, dialogue: row.dialogue, keywords: row.keywords, phrases: row.phrases },
    topics,
    done: await progress("speak", prompts.map((p) => p.id)),
    signedIn: !!userId,
  };
}

const examples = (v: unknown): GrammarExample[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && typeof (x as Record<string, unknown>).ko === "string").map((x) => ({ ko: String(x.ko), romanization: x.romanization ? String(x.romanization) : null, fa: x.fa ? String(x.fa) : null })) : [];
const quiz = (v: unknown): GrammarQuiz[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && typeof (x as Record<string, unknown>).question === "string").map((x) => ({ question: String(x.question), options: strings(x.options), answer: Number(x.answer) || 0 })) : [];

export async function getGrammarData(): Promise<GrammarData> {
  const empty: GrammarData = { ready: false, points: [], done: {}, signedIn: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const { userId } = await who();
  const { data, error } = await admin.from("grammar_points").select("id, level, pattern, title_fa, summary_fa, body_fa, examples, quiz, banner_url").eq("is_available", true).order("sort_order", { ascending: true });
  if (error) return { ...empty, signedIn: !!userId };
  const points: GrammarPoint[] = (data ?? []).map((g) => ({ id: g.id as string, level: g.level as GrammarLevel, pattern: g.pattern as string, title_fa: g.title_fa as string | null, summary_fa: g.summary_fa as string | null, body_fa: g.body_fa as string | null, examples: examples(g.examples), quiz: quiz(g.quiz), banner_url: g.banner_url as string | null }));
  return { ready: true, points, done: await progress("grammar", points.map((p) => p.id)), signedIn: !!userId };
}

const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/** The Conversation hub: published lesson conversations and how many the learner has finished (every situation done). */
export async function getConversationHub(): Promise<ConversationHub | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const { userId } = await who();
  const { data: rows, error } = await admin.from("speak_topics").select("id, topic_no, title, title_fa").eq("is_available", true).order("sort_order", { ascending: true }).order("topic_no", { ascending: true });
  if (error || !rows?.length) return null;
  const topics = rows.map((t) => ({ id: t.id as string, topic_no: Number(t.topic_no), title: t.title as string, title_fa: t.title_fa as string | null }));
  let completed = 0;
  if (userId) {
    const { data: ps } = await admin.from("speak_prompts").select("id, topic_id").in("topic_id", topics.map((t) => t.id));
    const done = await progress("speak", (ps ?? []).map((p) => p.id as string));
    const byTopic = new Map<string, string[]>();
    for (const p of ps ?? []) byTopic.set(p.topic_id as string, [...(byTopic.get(p.topic_id as string) ?? []), p.id as string]);
    completed = topics.filter((t) => {
      const ids = byTopic.get(t.id) ?? [];
      return ids.length > 0 && ids.every((id) => done[id]?.done);
    }).length;
  }
  return { topics, total: topics.length, completed, signedIn: !!userId };
}
