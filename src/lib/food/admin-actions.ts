"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { parseLyrics } from "@/lib/music/lyrics";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { FoodCategory, FoodChannelRow, FoodPlaylistRow, FoodTopicRow, FoodVideoRow } from "./types";
import { courseFiles } from "@/lib/media/store";

export type FoodAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}
function refresh() {
  revalidatePath("/admin/food");
  revalidatePath("/korea-life/food", "layout");
  revalidatePath("/korea-life");
}
const tags = (text: string) => [...new Set(text.split(/[,،\n]/).map((x) => x.trim().replace(/^#/, "")).filter(Boolean))].slice(0, 12);

export async function listFoodAdmin(): Promise<{ ready: boolean; channels: FoodChannelRow[]; topics: FoodTopicRow[]; videos: FoodVideoRow[]; playlists: FoodPlaylistRow[] }> {
  const store = await guard();
  const none = { ready: false, channels: [], topics: [], videos: [], playlists: [] };
  if (!store) return none;
  const [c, t, v, p] = await Promise.all([
    store.from("food_channels").select("*").order("sort_order", { ascending: true }),
    store.from("food_topics").select("*").order("sort_order", { ascending: true }),
    store.from("food_videos").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    store.from("food_playlists").select("*").order("sort_order", { ascending: true }),
  ]);
  if (c.error || t.error || v.error || p.error) return none;
  return { ready: true, channels: c.data as FoodChannelRow[], topics: t.data as FoodTopicRow[], videos: v.data as FoodVideoRow[], playlists: p.data as FoodPlaylistRow[] };
}

export async function createFoodUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safe = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await courseFiles(store).createSignedUploadUrl(`food/${Date.now()}-${safe}`);
  return error || !data ? { ok: false } : { ok: true, bucket: "courses", path: data.path, token: data.token };
}

export type FoodVideoInput = {
  id: string | null;
  channel_id: string;
  topic_id: string;
  category: FoodCategory;
  title: string;
  title_en: string;
  description: string;
  description_en: string;
  tags_text: string;
  thumbnail_url: string | null;
  video_path: string | null;
  duration_seconds: number | null;
  transcript_text: string;
  is_new: boolean;
  is_featured: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};

export async function saveFoodVideo(input: FoodVideoInput): Promise<FoodAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!input.title.trim()) return { ok: false, error: "title" };
  const row = {
    channel_id: input.channel_id || null,
    topic_id: input.topic_id || null,
    category: input.category,
    title: input.title.trim(),
    title_en: input.title_en.trim() || null,
    description: input.description.trim() || null,
    description_en: input.description_en.trim() || null,
    tags: tags(input.tags_text),
    thumbnail_url: input.thumbnail_url,
    video_path: input.video_path,
    duration_seconds: input.duration_seconds ? Math.round(input.duration_seconds * 10) / 10 : null,
    transcript: parseLyrics(input.transcript_text),
    is_new: input.is_new,
    is_featured: input.is_featured,
    is_available: input.is_available,
    is_preview: input.is_preview,
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
  };
  const { error } = input.id ? await store.from("food_videos").update(row).eq("id", input.id) : await store.from("food_videos").insert(row);
  if (error) {
    console.error("[admin/food] save video:", error.message);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

export async function deleteFoodVideo(id: string): Promise<FoodAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data } = await store.from("food_videos").select("video_path").eq("id", id).maybeSingle();
  const { error } = await store.from("food_videos").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  if (data?.video_path) await courseFiles(store).remove([data.video_path]);
  refresh();
  return { ok: true };
}

export type FoodChannelInput = { id: string | null; name: string; name_en: string; avatar_url: string | null; description: string; is_verified: boolean; sort_order: number };
export async function saveFoodChannel(input: FoodChannelInput): Promise<FoodAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!input.name.trim()) return { ok: false, error: "title" };
  const row = { name: input.name.trim(), name_en: input.name_en.trim() || null, avatar_url: input.avatar_url, description: input.description.trim() || null, is_verified: input.is_verified, sort_order: input.sort_order || 0 };
  const { error } = input.id ? await store.from("food_channels").update(row).eq("id", input.id) : await store.from("food_channels").insert(row);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}

export type FoodTopicInput = { id: string | null; title: string; title_en: string; image_url: string | null; sort_order: number };
export async function saveFoodTopic(input: FoodTopicInput): Promise<FoodAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!input.title.trim()) return { ok: false, error: "title" };
  const row = { title: input.title.trim(), title_en: input.title_en.trim() || null, image_url: input.image_url, sort_order: input.sort_order || 0 };
  const { error } = input.id ? await store.from("food_topics").update(row).eq("id", input.id) : await store.from("food_topics").insert(row);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}

export type FoodPlaylistInput = { id: string | null; title: string; title_en: string; cover_url: string | null; video_ids: string[]; is_available: boolean; sort_order: number };
export async function saveFoodPlaylist(input: FoodPlaylistInput): Promise<FoodAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!input.title.trim()) return { ok: false, error: "title" };
  const row = { title: input.title.trim(), title_en: input.title_en.trim() || null, cover_url: input.cover_url, video_ids: [...new Set(input.video_ids)], is_available: input.is_available, sort_order: input.sort_order || 0 };
  const { error } = input.id ? await store.from("food_playlists").update(row).eq("id", input.id) : await store.from("food_playlists").insert(row);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}

/** Deletes a channel, topic or playlist (videos keep existing without it). */
export async function deleteFoodItem(kind: "channel" | "topic" | "playlist", id: string): Promise<FoodAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const table = kind === "channel" ? "food_channels" : kind === "topic" ? "food_topics" : "food_playlists";
  const { error } = await store.from(table).delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}
