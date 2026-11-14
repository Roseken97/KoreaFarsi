"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { GrammarLevel } from "./types";
import { courseFiles } from "@/lib/media/store";

export type AiAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "lines" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}
function refresh() {
  revalidatePath("/admin/ai-practice");
  revalidatePath("/ai-hub", "layout");
}

/** "1:05" or "65" or "65.5" → seconds. */
function seconds(v: string | undefined): number {
  const t = (v ?? "").trim();
  if (!t) return 0;
  const n = t.split(":").reduce((acc, p) => acc * 60 + Number(p), 0);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
}
/** Lines of "a | b | c": blank lines and lines starting with # are skipped. */
function rows(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("|").map((x) => x.trim()));
}
const opt = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

export async function listAiPracticeAdmin() {
  const store = await guard();
  const none = { ready: false, shadow: [] as Row[], listen: [] as Row[], speak: [] as Row[], grammar: [] as Row[] };
  if (!store) return none;
  const [sl, ss, ll, lq, st, sp, gp] = await Promise.all([
    store.from("shadow_lessons").select("*").order("sort_order", { ascending: true }).order("lesson_no", { ascending: true }),
    store.from("shadow_sentences").select("*").order("position", { ascending: true }),
    store.from("listen_lessons").select("*").order("sort_order", { ascending: true }).order("lesson_no", { ascending: true }),
    store.from("listen_questions").select("*").order("position", { ascending: true }),
    store.from("speak_topics").select("*").order("sort_order", { ascending: true }).order("topic_no", { ascending: true }),
    store.from("speak_prompts").select("*").order("position", { ascending: true }),
    store.from("grammar_points").select("*").order("sort_order", { ascending: true }),
  ]);
  const shadowOk = !sl.error && !ss.error;
  const modesOk = !ll.error && !lq.error && !st.error && !sp.error && !gp.error;
  const attach = (parents: Row[] | null, children: Row[] | null, key: string, as: string): Row[] => (parents ?? []).map((p) => ({ ...p, [as]: (children ?? []).filter((c) => c[key] === p.id) }));
  return {
    ready: shadowOk && modesOk,
    shadow: shadowOk ? attach(sl.data as Row[], ss.data as Row[], "lesson_id", "sentences") : [],
    listen: modesOk ? attach(ll.data as Row[], lq.data as Row[], "lesson_id", "questions") : [],
    speak: modesOk ? attach(st.data as Row[], sp.data as Row[], "topic_id", "prompts") : [],
    grammar: modesOk ? ((gp.data ?? []) as Row[]) : [],
  };
}
type Row = Record<string, unknown>;

export async function createAiUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safe = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await courseFiles(store).createSignedUploadUrl(`ai-practice/${Date.now()}-${safe}`);
  return error || !data ? { ok: false } : { ok: true, bucket: "courses", path: data.path, token: data.token };
}

async function upsertParent(store: NonNullable<Awaited<ReturnType<typeof guard>>>, table: string, id: string | null, row: Record<string, unknown>): Promise<{ id: string } | null> {
  if (id) {
    const { error } = await store.from(table).update(row).eq("id", id);
    return error ? null : { id };
  }
  const { data, error } = await store.from(table).insert(row).select("id").single();
  return error || !data ? null : { id: data.id as string };
}
async function replaceChildren(store: NonNullable<Awaited<ReturnType<typeof guard>>>, table: string, key: string, parent: string, children: Record<string, unknown>[]) {
  await store.from(table).delete().eq(key, parent);
  if (!children.length) return true;
  const { error } = await store.from(table).insert(children.map((c) => ({ ...c, [key]: parent })));
  if (error) console.error(`[admin/ai-practice] ${table}:`, error.message);
  return !error;
}

type LessonBase = { id: string | null; lesson_no: number; title: string; title_fa: string; subtitle_fa: string; video_path: string | null; poster_url: string | null; banner_url: string | null; duration_seconds: number | null; is_available: boolean; sort_order: number };

/** Sentences, one per line: ko | romanization | persian | start | end */
export async function saveShadowLesson(i: LessonBase & { sentences_text: string }): Promise<AiAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!i.title.trim()) return { ok: false, error: "title" };
  const lines = rows(i.sentences_text).filter((r) => r[0]);
  const parent = await upsertParent(store, "shadow_lessons", i.id, { lesson_no: i.lesson_no || 1, title: i.title.trim(), title_fa: opt(i.title_fa), subtitle_fa: opt(i.subtitle_fa), video_path: i.video_path, poster_url: i.poster_url, banner_url: i.banner_url, duration_seconds: i.duration_seconds ? Math.round(i.duration_seconds * 10) / 10 : null, is_available: i.is_available, sort_order: i.sort_order || 0 });
  if (!parent) return { ok: false, error: "generic" };
  const ok = await replaceChildren(store, "shadow_sentences", "lesson_id", parent.id, lines.map((r, k) => ({ position: k + 1, ko: r[0], romanization: opt(r[1]), fa: opt(r[2]), start_s: seconds(r[3]), end_s: seconds(r[4]) })));
  if (!ok) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}

/** Questions, one per line: question (Persian) | question (Korean, optional) | option 1 ; option 2 ; … | right option number | start | end | explanation */
export async function saveListenLesson(i: LessonBase & { questions_text: string }): Promise<AiAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!i.title.trim()) return { ok: false, error: "title" };
  const lines = rows(i.questions_text).filter((r) => r[0] && r[2]);
  const parent = await upsertParent(store, "listen_lessons", i.id, { lesson_no: i.lesson_no || 1, title: i.title.trim(), title_fa: opt(i.title_fa), subtitle_fa: opt(i.subtitle_fa), video_path: i.video_path, poster_url: i.poster_url, banner_url: i.banner_url, duration_seconds: i.duration_seconds ? Math.round(i.duration_seconds * 10) / 10 : null, is_available: i.is_available, sort_order: i.sort_order || 0 });
  if (!parent) return { ok: false, error: "generic" };
  const ok = await replaceChildren(
    store,
    "listen_questions",
    "lesson_id",
    parent.id,
    lines.map((r, k) => {
      const options = (r[2] ?? "").split(";").map((x) => x.trim()).filter(Boolean);
      const answer = Math.min(options.length - 1, Math.max(0, (Number(r[3]) || 1) - 1));
      return { position: k + 1, question_fa: r[0], question_ko: opt(r[1]), options, answer, start_s: seconds(r[4]), end_s: seconds(r[5]), explanation_fa: opt(r[6]) };
    }),
  );
  if (!ok) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}

/** Prompts, one per line: situation (Persian) | situation (Korean, optional) | model answer (Korean) | romanization | model answer (Persian) */
export async function saveSpeakTopic(i: {
  id: string | null;
  topic_no: number;
  title: string;
  title_fa: string;
  subtitle_fa: string;
  banner_url: string | null;
  is_available: boolean;
  sort_order: number;
  prompts_text: string;
  /** The lesson conversation (migration 0060). Dialogue lines: A or B | Korean | Persian. Words and phrases: Korean | Persian. */
  conversation?: { video_path: string | null; poster_url: string | null; speaker_a: string; speaker_a_image: string | null; speaker_b: string; speaker_b_image: string | null; dialogue_text: string; keywords_text: string; phrases_text: string };
}): Promise<AiAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!i.title.trim()) return { ok: false, error: "title" };
  const lines = rows(i.prompts_text).filter((r) => r[0] && r[2]);
  const parent = await upsertParent(store, "speak_topics", i.id, { topic_no: i.topic_no || 1, title: i.title.trim(), title_fa: opt(i.title_fa), subtitle_fa: opt(i.subtitle_fa), banner_url: i.banner_url, is_available: i.is_available, sort_order: i.sort_order || 0 });
  if (!parent) return { ok: false, error: "generic" };
  const ok = await replaceChildren(store, "speak_prompts", "topic_id", parent.id, lines.map((r, k) => ({ position: k + 1, prompt_fa: r[0], prompt_ko: opt(r[1]), sample_ko: r[2], romanization: opt(r[3]), sample_fa: opt(r[4]) })));
  if (!ok) return { ok: false, error: "generic" };
  if (i.conversation) {
    const c = i.conversation;
    const pairs = (text: string) => rows(text).filter((r) => r[0]).map((r) => ({ ko: r[0], fa: opt(r[1]) }));
    const { error } = await store
      .from("speak_topics")
      .update({
        video_path: c.video_path,
        poster_url: c.poster_url,
        speakers: [
          { name: c.speaker_a.trim() || "A", image_url: c.speaker_a_image },
          { name: c.speaker_b.trim() || "B", image_url: c.speaker_b_image },
        ],
        dialogue: rows(c.dialogue_text)
          .filter((r) => r[1])
          .map((r) => ({ who: /^(b|2|ب)$/i.test(r[0]) || r[0] === c.speaker_b.trim() ? 1 : 0, ko: r[1], fa: opt(r[2]) })),
        keywords: pairs(c.keywords_text),
        phrases: pairs(c.phrases_text),
      })
      .eq("id", parent.id);
    if (error) return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

/** Examples: ko | romanization | persian. Quiz: question | option 1 ; option 2 ; … | right option number. */
export async function saveGrammarPoint(i: { id: string | null; level: GrammarLevel; pattern: string; title_fa: string; summary_fa: string; body_fa: string; examples_text: string; quiz_text: string; banner_url: string | null; is_available: boolean; sort_order: number }): Promise<AiAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!i.pattern.trim()) return { ok: false, error: "title" };
  const examples = rows(i.examples_text).filter((r) => r[0]).map((r) => ({ ko: r[0], romanization: opt(r[1]), fa: opt(r[2]) }));
  const quiz = rows(i.quiz_text)
    .filter((r) => r[0] && r[1])
    .map((r) => {
      const options = r[1].split(";").map((x) => x.trim()).filter(Boolean);
      return { question: r[0], options, answer: Math.min(options.length - 1, Math.max(0, (Number(r[2]) || 1) - 1)) };
    });
  const parent = await upsertParent(store, "grammar_points", i.id, { level: i.level, pattern: i.pattern.trim(), title_fa: opt(i.title_fa), summary_fa: opt(i.summary_fa), body_fa: opt(i.body_fa), examples, quiz, banner_url: i.banner_url, is_available: i.is_available, sort_order: i.sort_order || 0 });
  if (!parent) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}

export async function deleteAiItem(kind: "shadow" | "listen" | "speak" | "grammar", id: string): Promise<AiAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const table = { shadow: "shadow_lessons", listen: "listen_lessons", speak: "speak_topics", grammar: "grammar_points" }[kind];
  if (kind === "shadow" || kind === "listen") {
    const { data } = await store.from(table).select("video_path").eq("id", id).maybeSingle();
    const { error } = await store.from(table).delete().eq("id", id);
    if (error) return { ok: false, error: "generic" };
    if (data?.video_path) await courseFiles(store).remove([data.video_path as string]);
  } else {
    const { error } = await store.from(table).delete().eq("id", id);
    if (error) return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}
