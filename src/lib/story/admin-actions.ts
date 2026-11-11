"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { parseLyrics } from "@/lib/music/lyrics";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { StoryBookRow, StoryCategory, StoryChapterRow, StoryEpisodeRow, StoryPage, StoryPageRow } from "./types";

export type StoryAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}
function refresh() {
  revalidatePath("/admin/story");
  revalidatePath("/korea-life/story", "layout");
  revalidatePath("/korea-life");
}

export async function listStoryAdmin() {
  const store = await guard();
  const none = { ready: false, books: [] as StoryBookRow[], chapters: [] as StoryChapterRow[] };
  if (!store) return none;
  const [b, c] = await Promise.all([
    store.from("story_books").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    store.from("story_chapters").select("*").order("number", { ascending: true }),
  ]);
  if (b.error || c.error) return none;
  return { ready: true, books: b.data as StoryBookRow[], chapters: c.data as StoryChapterRow[] };
}

export async function createStoryUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safe = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await store.storage.from("courses").createSignedUploadUrl(`story/${Date.now()}-${safe}`);
  return error || !data ? { ok: false } : { ok: true, bucket: "courses", path: data.path, token: data.token };
}

/** Lets the admin time the pages of a chapter whose narration is already uploaded. */
export async function getStoryAdminAudioUrl(path: string): Promise<string | null> {
  const store = await guard();
  if (!store || !path.startsWith("story/")) return null;
  const { data } = await store.storage.from("courses").createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

async function upsert(table: string, id: string | null, row: Record<string, unknown>): Promise<StoryAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = id ? await store.from(table).update(row).eq("id", id) : await store.from(table).insert(row);
  if (error) {
    console.error(`[admin/story] ${table}:`, error.message);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

export type StoryBookInput = {
  id: string | null;
  title: string;
  title_fa: string;
  title_en: string;
  author: string;
  author_fa: string;
  narrator: string;
  category: StoryCategory;
  description: string;
  description_en: string;
  cover_url: string | null;
  is_featured: boolean;
  is_new: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};
export async function saveStoryBook(i: StoryBookInput): Promise<StoryAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  const t = (s: string) => s.trim() || null;
  return upsert("story_books", i.id, {
    title: i.title.trim(),
    title_fa: t(i.title_fa),
    title_en: t(i.title_en),
    author: t(i.author),
    author_fa: t(i.author_fa),
    narrator: t(i.narrator),
    category: i.category,
    description: t(i.description),
    description_en: t(i.description_en),
    cover_url: i.cover_url,
    is_featured: i.is_featured,
    is_new: i.is_new,
    is_available: i.is_available,
    is_preview: i.is_preview,
    sort_order: i.sort_order || 0,
  });
}

export type StoryChapterInput = {
  id: string | null;
  book_id: string;
  number: number;
  title: string;
  title_fa: string;
  audio_path: string | null;
  duration_seconds: number | null;
  transcript_text: string;
  pages: StoryPage[];
  is_available: boolean;
};
export async function saveStoryChapter(i: StoryChapterInput): Promise<StoryAdminResult> {
  if (!i.book_id) return { ok: false, error: "title" };
  const pages = i.pages
    .filter((p) => Number.isFinite(p.t) && p.t >= 0)
    .map((p) => ({ t: Math.round(p.t * 100) / 100, image: p.image }))
    .sort((a, b) => a.t - b.t)
    .slice(0, 500);
  return upsert("story_chapters", i.id, {
    book_id: i.book_id,
    number: Number.isFinite(i.number) && i.number > 0 ? Math.round(i.number) : 1,
    title: i.title.trim() || null,
    title_fa: i.title_fa.trim() || null,
    audio_path: i.audio_path,
    duration_seconds: i.duration_seconds ? Math.round(i.duration_seconds * 10) / 10 : null,
    transcript: parseLyrics(i.transcript_text),
    pages,
    is_available: i.is_available,
  });
}

export async function deleteStoryItem(kind: "book" | "chapter", id: string): Promise<StoryAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const table = kind === "book" ? "story_books" : "story_chapters";
  const { data: paths } =
    kind === "book" ? await store.from("story_chapters").select("audio_path").eq("book_id", id) : await store.from("story_chapters").select("audio_path").eq("id", id);
  const chapterIds = kind === "book" ? ((await store.from("story_chapters").select("id").eq("book_id", id)).data ?? []).map((c) => c.id as string) : [id];
  const episodeIds = chapterIds.length ? ((await store.from("story_episodes").select("id").in("chapter_id", chapterIds)).data ?? []).map((e) => e.id as string) : [];
  const pageFiles = episodeIds.length ? ((await store.from("story_pages").select("audio_path").in("episode_id", episodeIds)).data ?? []).map((r) => r.audio_path as string | null) : [];
  const { error } = await store.from(table).delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  const files = [...(paths ?? []).map((p) => p.audio_path as string | null), ...pageFiles].filter((p): p is string => !!p);
  if (files.length) await store.storage.from("courses").remove(files);
  refresh();
  return { ok: true };
}

/* ---------- episodes and their pages ---------- */

/** A chapter's episodes with all their page rows, for the editor. */
export async function listStoryEpisodes(chapterId: string): Promise<{ ok: true; episodes: StoryEpisodeRow[]; pages: StoryPageRow[] } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const e = await store.from("story_episodes").select("id, chapter_id, number, title, title_fa, page_count, is_available").eq("chapter_id", chapterId).order("number", { ascending: true });
  if (e.error) return { ok: false };
  const ids = (e.data ?? []).map((x) => x.id as string);
  const p = ids.length ? await store.from("story_pages").select("*").in("episode_id", ids).order("position", { ascending: true }) : { data: [], error: null };
  if (p.error) return { ok: false };
  return { ok: true, episodes: (e.data ?? []) as StoryEpisodeRow[], pages: (p.data ?? []) as StoryPageRow[] };
}

async function recount(store: NonNullable<Awaited<ReturnType<typeof guard>>>, episodeId: string) {
  const { data } = await store.from("story_pages").select("text_ko, text_fa, image_url, audio_path").eq("episode_id", episodeId);
  const n = (data ?? []).filter((r) => r.text_ko || r.text_fa || r.image_url || r.audio_path).length;
  await store.from("story_episodes").update({ page_count: n }).eq("id", episodeId);
}

/** Adds empty episode slots to a chapter (10 by default, numbered after the last one). */
export async function createStoryEpisodes(chapterId: string, count = 10): Promise<StoryAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data: last } = await store.from("story_episodes").select("number").eq("chapter_id", chapterId).order("number", { ascending: false }).limit(1);
  const start = (last?.[0]?.number as number | undefined) ?? 0;
  const rows = Array.from({ length: Math.max(1, Math.min(50, count)) }, (_, i) => ({ chapter_id: chapterId, number: start + i + 1, is_available: true }));
  const { error } = await store.from("story_episodes").insert(rows);
  if (error) {
    console.error("[admin/story] episodes:", error.message);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

export async function saveStoryEpisode(i: { id: string; title: string; title_fa: string; is_available: boolean }): Promise<StoryAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("story_episodes").update({ title: i.title.trim() || null, title_fa: i.title_fa.trim() || null, is_available: i.is_available }).eq("id", i.id);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}

/** Adds empty page slots to an episode (20 by default, numbered after the last one). */
export async function createStoryPages(episodeId: string, count = 20): Promise<StoryAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data: last } = await store.from("story_pages").select("position").eq("episode_id", episodeId).order("position", { ascending: false }).limit(1);
  const start = (last?.[0]?.position as number | undefined) ?? 0;
  const rows = Array.from({ length: Math.max(1, Math.min(60, count)) }, (_, i) => ({ episode_id: episodeId, position: start + i + 1 }));
  const { error } = await store.from("story_pages").insert(rows);
  if (error) return { ok: false, error: "generic" };
  return { ok: true };
}

export type StoryPageInput = { id: string; text_ko: string; text_fa: string; image_url: string | null; audio_path: string | null; duration_seconds: number | null };
export async function saveStoryPage(i: StoryPageInput): Promise<StoryAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data, error } = await store
    .from("story_pages")
    .update({
      text_ko: i.text_ko.trim() || null,
      text_fa: i.text_fa.trim() || null,
      image_url: i.image_url,
      audio_path: i.audio_path,
      duration_seconds: i.duration_seconds ? Math.round(i.duration_seconds * 10) / 10 : null,
    })
    .eq("id", i.id)
    .select("episode_id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: "generic" };
  await recount(store, data.episode_id as string);
  refresh();
  return { ok: true };
}

export async function deleteStoryEpisodeItem(kind: "episode" | "page", id: string): Promise<StoryAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (kind === "page") {
    const { data: row } = await store.from("story_pages").select("episode_id, audio_path").eq("id", id).maybeSingle();
    const { error } = await store.from("story_pages").delete().eq("id", id);
    if (error) return { ok: false, error: "generic" };
    if (row?.audio_path) await store.storage.from("courses").remove([row.audio_path as string]);
    if (row?.episode_id) await recount(store, row.episode_id as string);
  } else {
    const { data: rows } = await store.from("story_pages").select("audio_path").eq("episode_id", id);
    const { error } = await store.from("story_episodes").delete().eq("id", id);
    if (error) return { ok: false, error: "generic" };
    const files = (rows ?? []).map((r) => r.audio_path as string | null).filter((p): p is string => !!p);
    if (files.length) await store.storage.from("courses").remove(files);
  }
  refresh();
  return { ok: true };
}
