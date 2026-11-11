import "server-only";
import { cache } from "react";
import type { LyricLine } from "@/lib/music/types";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { StoryBookRow, StoryChapter, StoryData, StoryEpisode, StoryPage } from "./types";

const lines = (v: unknown): LyricLine[] =>
  Array.isArray(v) ? v.filter((l): l is Record<string, unknown> => !!l && typeof l === "object").map((l) => ({ t: typeof l.t === "number" ? l.t : null, ko: String(l.ko ?? ""), fa: String(l.fa ?? "") })) : [];
const pages = (v: unknown): StoryPage[] =>
  Array.isArray(v)
    ? v
        .filter((p): p is Record<string, unknown> => !!p && typeof p === "object" && typeof p.t === "number")
        .map((p) => ({ t: p.t as number, image: typeof p.image === "string" ? p.image : null }))
        .sort((a, b) => a.t - b.t)
    : [];

/** Every Korea Story book and chapter (no storage paths) and this learner's favourites, place and marks. Empty until migration 0052. */
export const getStoryData = cache(async function getStoryData(): Promise<StoryData> {
  const empty: StoryData = { books: [], chapters: [], episodes: [], favorites: [], progress: [], marks: [], signedIn: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const supabase = await createClient();
  const [preview, auth] = await Promise.all([isCreator(), supabase.auth.getUser()]);
  const userId = auth.data.user?.id ?? null;

  const bq = admin.from("story_books").select("*");
  const [bo, ch, ep] = await Promise.all([
    (preview ? bq.or("is_available.eq.true,is_preview.eq.true") : bq.eq("is_available", true)).order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    admin.from("story_chapters").select("id, book_id, number, title, title_fa, duration_seconds, transcript, pages, audio_path, is_available").order("number", { ascending: true }),
    // Empty until migration 0056; the books still work without it.
    admin.from("story_episodes").select("id, chapter_id, number, title, title_fa, page_count, is_available").order("number", { ascending: true }),
  ]);
  if (bo.error) {
    console.error("[story] books:", bo.error.message);
    return { ...empty, signedIn: !!userId };
  }
  const books = ((bo.data ?? []) as StoryBookRow[]).map((b) => ({
    id: b.id,
    title: b.title,
    title_fa: b.title_fa,
    title_en: b.title_en,
    author: b.author,
    author_fa: b.author_fa,
    narrator: b.narrator,
    category: b.category,
    description: b.description,
    description_en: b.description_en,
    cover_url: b.cover_url,
    is_featured: b.is_featured,
    is_new: b.is_new,
    created_at: b.created_at,
  }));
  const ids = new Set(books.map((b) => b.id));
  const chapters: StoryChapter[] = (ch.data ?? [])
    .filter((c) => ids.has(c.book_id as string) && (c.is_available || preview))
    .map((c) => ({
      id: c.id as string,
      book_id: c.book_id as string,
      number: Number(c.number),
      title: c.title as string | null,
      title_fa: c.title_fa as string | null,
      duration_seconds: c.duration_seconds === null ? null : Number(c.duration_seconds),
      transcript: lines(c.transcript),
      pages: pages(c.pages),
      has_audio: !!c.audio_path,
    }));
  const chapterIds = new Set(chapters.map((c) => c.id));
  // Learners see episodes that are published and have at least one filled page; admins previewing see all.
  const episodes: StoryEpisode[] = ep.error
    ? []
    : (ep.data ?? [])
        .filter((e) => chapterIds.has(e.chapter_id as string) && (preview || (e.is_available && Number(e.page_count) > 0)))
        .map((e) => ({ id: e.id as string, chapter_id: e.chapter_id as string, number: Number(e.number), title: e.title as string | null, title_fa: e.title_fa as string | null, page_count: Number(e.page_count) }));
  const data: StoryData = { books, chapters, episodes, favorites: [], progress: [], marks: [], signedIn: !!userId };
  if (userId) {
    const [f, p, mk] = await Promise.all([
      supabase.from("story_favorites").select("book_id").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("story_progress").select("book_id, chapter_id, position, updated_at, episode_id, page_index").eq("user_id", userId).order("updated_at", { ascending: false }),
      supabase.from("story_marks").select("id, chapter_id, page, note, created_at").eq("user_id", userId).order("created_at", { ascending: false }),
    ]);
    data.favorites = (f.data ?? []).map((x) => x.book_id as string);
    data.progress = (p.data ?? []).map((x) => ({ book_id: x.book_id as string, chapter_id: x.chapter_id as string, position: Number(x.position), updated_at: x.updated_at as string, episode_id: (x.episode_id as string | null) ?? null, page_index: x.page_index === null || x.page_index === undefined ? null : Number(x.page_index) }));
    data.marks = (mk.data ?? []).map((x) => ({ id: x.id as string, chapter_id: x.chapter_id as string, page: Number(x.page), note: x.note as string | null, created_at: x.created_at as string }));
  }
  return data;
});
