"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { draftVocabulary } from "./generate";
import { toContent, type VocabContent, type VocabItemRow, type VocabStatus } from "./types";

async function guard() {
  const [user, store] = [await getAdminUser(), supabaseAdmin()];
  return user && store ? store : null;
}
const refresh = () => {
  revalidatePath("/admin/vocabulary");
  revalidatePath("/vocab");
};

export type LessonOption = { id: string; title: string; unit: string; course: string; course_id: string; drafts: number; approved: number };

/** Every lesson (course › unit › lesson, in order) with how many words it has in draft and approved. */
export async function listVocabLessons(): Promise<{ ready: boolean; lessons: LessonOption[] }> {
  const store = await guard();
  if (!store) return { ready: false, lessons: [] };
  const [c, u, l, v] = await Promise.all([
    store.from("courses").select("id, title"),
    store.from("course_units").select("id, title, sort_order"),
    store.from("course_lessons").select("id, title, unit_id, course_id, sort_order"),
    store.from("vocab_items").select("lesson_id, status"),
  ]);
  if (v.error) return { ready: false, lessons: [] };
  const course = new Map((c.data ?? []).map((x) => [x.id as string, x.title as string]));
  const unit = new Map((u.data ?? []).map((x) => [x.id as string, { title: x.title as string, order: Number(x.sort_order) }]));
  const counts = new Map<string, { d: number; a: number }>();
  for (const r of v.data ?? []) {
    const k = r.lesson_id as string;
    const n = counts.get(k) ?? { d: 0, a: 0 };
    if (r.status === "approved") n.a++;
    else n.d++;
    counts.set(k, n);
  }
  const lessons = (l.data ?? [])
    .map((x) => ({
      id: x.id as string,
      title: x.title as string,
      unit: unit.get(x.unit_id as string)?.title ?? "",
      unitOrder: unit.get(x.unit_id as string)?.order ?? 0,
      order: Number(x.sort_order),
      course: course.get(x.course_id as string) ?? "",
      course_id: x.course_id as string,
      drafts: counts.get(x.id as string)?.d ?? 0,
      approved: counts.get(x.id as string)?.a ?? 0,
    }))
    .sort((a, b) => a.course.localeCompare(b.course) || a.unitOrder - b.unitOrder || a.order - b.order)
    .map((x) => ({ id: x.id, title: x.title, unit: x.unit, course: x.course, course_id: x.course_id, drafts: x.drafts, approved: x.approved }));
  return { ready: true, lessons };
}

export async function listLessonVocab(lessonId: string): Promise<VocabItemRow[]> {
  const store = await guard();
  if (!store) return [];
  const { data } = await store.from("vocab_items").select("*").eq("lesson_id", lessonId).order("position", { ascending: true });
  return (data ?? []).map((r) => ({ ...(r as VocabItemRow), content: toContent(r.content) }));
}

export type DraftOutcome = { ok: true; added: number; updated: number; skipped: string[] } | { ok: false; error: string };

/** Sends the pasted source to AI and stores a draft for each word. Words the admin edited or approved are never replaced. */
export async function draftLessonVocab(lessonId: string, source: string): Promise<DraftOutcome> {
  const store = await guard();
  if (!store) return { ok: false, error: "Only admins can do this." };
  const text = source.trim().slice(0, 8000);
  if (!text) return { ok: false, error: "Paste the words from your book first." };
  const { data: lesson } = await store.from("course_lessons").select("id, title, course_id").eq("id", lessonId).maybeSingle();
  if (!lesson) return { ok: false, error: "Lesson not found." };

  const r = await draftVocabulary(text, lesson.title as string);
  if (!r.ok)
    return {
      ok: false,
      error: r.error === "not_configured" ? "AI isn't connected (ANTHROPIC_API_KEY is missing)." : r.error === "refused" ? "The AI declined this text." : r.error === "empty" ? "Paste the words first." : "The draft failed. Try again with fewer words.",
    };

  const { data: existing } = await store.from("vocab_items").select("id, ko, status, edited, position").eq("lesson_id", lessonId);
  const byKo = new Map((existing ?? []).map((e) => [e.ko as string, e]));
  let next = Math.max(0, ...(existing ?? []).map((e) => Number(e.position))) + 1;
  let added = 0;
  let updated = 0;
  const skipped: string[] = [];
  for (const item of r.items) {
    const { ko, ...content } = item;
    const old = byKo.get(ko);
    if (old && (old.edited || old.status === "approved")) {
      skipped.push(ko);
      continue;
    }
    const row = { lesson_id: lessonId, course_id: lesson.course_id, ko, content, source_text: text, status: "draft", edited: false, updated_at: new Date().toISOString() };
    const res = old ? await store.from("vocab_items").update(row).eq("id", old.id) : await store.from("vocab_items").insert({ ...row, position: next++ });
    if (res.error) {
      console.error("[admin/vocab] save:", res.error.message);
      continue;
    }
    if (old) updated++;
    else added++;
  }
  refresh();
  return { ok: true, added, updated, skipped };
}

/** Saves the admin's edits; the word is then marked as hand-edited. */
export async function saveVocabItem(id: string, ko: string, content: VocabContent): Promise<{ ok: boolean }> {
  const store = await guard();
  if (!store || !ko.trim()) return { ok: false };
  const { error } = await store.from("vocab_items").update({ ko: ko.trim(), content: toContent(content), edited: true, updated_at: new Date().toISOString() }).eq("id", id);
  if (!error) refresh();
  return { ok: !error };
}

export async function setVocabStatus(ids: string[], status: VocabStatus): Promise<{ ok: boolean }> {
  const store = await guard();
  if (!store || ids.length === 0) return { ok: false };
  const { error } = await store.from("vocab_items").update({ status, updated_at: new Date().toISOString() }).in("id", ids);
  if (!error) refresh();
  return { ok: !error };
}

export async function deleteVocabItem(id: string): Promise<{ ok: boolean }> {
  const store = await guard();
  if (!store) return { ok: false };
  const { error } = await store.from("vocab_items").delete().eq("id", id);
  if (!error) refresh();
  return { ok: !error };
}

/** A fresh AI draft of one word from its saved source (replaces hand edits — the editor asks first). */
export async function redraftVocabItem(id: string): Promise<{ ok: true; content: VocabContent } | { ok: false; error: string }> {
  const store = await guard();
  if (!store) return { ok: false, error: "Only admins can do this." };
  const { data: row } = await store.from("vocab_items").select("ko, source_text, lesson_id").eq("id", id).maybeSingle();
  if (!row) return { ok: false, error: "Not found." };
  const { data: lesson } = await store.from("course_lessons").select("title").eq("id", row.lesson_id).maybeSingle();
  const source = `${row.source_text ?? row.ko}\n\n(Prepare ONLY this word: ${row.ko})`;
  const r = await draftVocabulary(source, (lesson?.title as string) ?? "");
  if (!r.ok) return { ok: false, error: "The draft failed. Try again." };
  const item = r.items.find((x) => x.ko === row.ko) ?? r.items[0];
  const content = toContent(item);
  const { error } = await store.from("vocab_items").update({ content, status: "draft", edited: false, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, error: "Couldn't save." };
  refresh();
  return { ok: true, content: toContent(content) };
}
