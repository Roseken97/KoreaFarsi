"use server";

import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

/** Signed narration URL for a chapter (signed-in learners; admins also get preview books). */
export async function getStoryAudioUrl(chapterId: string): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const { userId } = await me();
  if (!userId) return null;
  const preview = await isCreator();
  const { data: c } = await admin.from("story_chapters").select("audio_path, is_available, book:story_books(is_available, is_preview)").eq("id", chapterId).maybeSingle();
  const book = (Array.isArray(c?.book) ? c?.book[0] : c?.book) as { is_available: boolean; is_preview: boolean } | null | undefined;
  // Learners: available chapter of an available book. Admins: anything they can preview.
  if (!c?.audio_path || !book || !((c.is_available && book.is_available) || (preview && (book.is_available || book.is_preview)))) return null;
  const { data } = await admin.storage.from("courses").createSignedUrl(c.audio_path, 60 * 60 * 6);
  return data?.signedUrl ?? null;
}

export async function setStoryFavorite(bookId: string, on: boolean): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = on ? await supabase.from("story_favorites").upsert({ user_id: userId, book_id: bookId }) : await supabase.from("story_favorites").delete().eq("user_id", userId).eq("book_id", bookId);
  return !error;
}

/** The player's heart works on chapters; a chapter's heart is its book's. */
export async function setStoryChapterFavorite(chapterId: string, on: boolean): Promise<boolean> {
  const admin = supabaseAdmin();
  if (!admin) return false;
  const { data } = await admin.from("story_chapters").select("book_id").eq("id", chapterId).maybeSingle();
  return data?.book_id ? setStoryFavorite(data.book_id as string, on) : false;
}

/** Remembers where the learner is in a book (one row per book). */
export async function saveStoryProgress(bookId: string, chapterId: string, position: number): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = await supabase
    .from("story_progress")
    .upsert({ user_id: userId, book_id: bookId, chapter_id: chapterId, position: Math.max(0, Math.round(position * 10) / 10), updated_at: new Date().toISOString() });
  return !error;
}

export async function addStoryMark(chapterId: string, page: number, note: string | null): Promise<{ id: string; created_at: string } | null> {
  const { supabase, userId } = await me();
  if (!userId) return null;
  const text = note?.trim().slice(0, 1000) || null;
  const { data, error } = await supabase.from("story_marks").insert({ user_id: userId, chapter_id: chapterId, page: Math.max(0, Math.round(page)), note: text }).select("id, created_at").single();
  return error || !data ? null : { id: data.id as string, created_at: data.created_at as string };
}

export async function deleteStoryMark(id: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  return !(await supabase.from("story_marks").delete().eq("id", id).eq("user_id", userId)).error;
}
