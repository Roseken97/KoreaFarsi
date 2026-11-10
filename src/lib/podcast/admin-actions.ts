"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { parseLyrics } from "@/lib/music/lyrics";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { PodcastEpisodeRow, PodcastLevel, PodcastPlaylist } from "./types";

export type PodcastAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "product" | "migration" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}

function refresh() {
  revalidatePath("/admin/podcasts");
  revalidatePath("/korea-life/podcast", "layout");
  revalidatePath("/korea-life");
}

export type PodcastProductOption = { id: string; slug: string; title: string; price: number };

/** Everything for the admin page; `ready` is false until migration 0045 has run. */
export async function listPodcastAdmin(): Promise<{ ready: boolean; episodes: PodcastEpisodeRow[]; playlists: PodcastPlaylist[]; products: PodcastProductOption[] }> {
  const store = await guard();
  const none = { ready: false, episodes: [], playlists: [], products: [] };
  if (!store) return none;
  const [eps, lists, products] = await Promise.all([
    store.from("podcast_episodes").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    store.from("podcast_playlists").select("*").order("sort_order", { ascending: true }),
    store.from("products").select("id, slug, title, price").eq("category", "podcast").order("created_at", { ascending: false }),
  ]);
  if (eps.error || lists.error) {
    console.error("[admin/podcasts] list:", eps.error?.message ?? lists.error?.message);
    return none;
  }
  return { ready: true, episodes: (eps.data ?? []) as PodcastEpisodeRow[], playlists: (lists.data ?? []) as PodcastPlaylist[], products: (products.data ?? []) as PodcastProductOption[] };
}

/** Signed upload into the private "courses" bucket under podcasts/. */
export async function createPodcastUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safeName = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await store.storage.from("courses").createSignedUploadUrl(`podcasts/${Date.now()}-${safeName}`);
  if (error || !data) return { ok: false };
  return { ok: true, bucket: "courses", path: data.path, token: data.token };
}

/** Playable URL of an uploaded episode, for the admin's transcript timing tool. */
export async function getAdminPodcastAudioUrl(path: string): Promise<string | null> {
  const store = await guard();
  if (!store || !path.startsWith("podcasts/")) return null;
  const { data } = await store.storage.from("courses").createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export type EpisodeInput = {
  id: string | null;
  title: string;
  title_en: string;
  host: string;
  host_image_url: string | null;
  description: string;
  description_en: string;
  category: string;
  level: PodcastLevel | "";
  cover_url: string | null;
  cover_video_url: string | null;
  audio_path: string | null;
  duration_seconds: number | null;
  transcript_text: string;
  is_premium: boolean;
  product_id: string;
  is_featured: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};

export async function saveEpisode(input: EpisodeInput): Promise<PodcastAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const title = input.title.trim();
  if (!title) return { ok: false, error: "title" };
  if (input.is_premium && !input.product_id) return { ok: false, error: "product" };
  const row = {
    title,
    title_en: input.title_en.trim() || null,
    host: input.host.trim(),
    host_image_url: input.host_image_url,
    description: input.description.trim() || null,
    description_en: input.description_en.trim() || null,
    category: input.category.trim() || null,
    level: input.level || null,
    cover_url: input.cover_url,
    cover_video_url: input.cover_video_url,
    audio_path: input.audio_path,
    duration_seconds: input.duration_seconds ? Math.round(input.duration_seconds * 10) / 10 : null,
    transcript: parseLyrics(input.transcript_text),
    is_premium: input.is_premium,
    product_id: input.is_premium ? input.product_id : null,
    is_featured: input.is_featured,
    is_available: input.is_available,
    is_preview: input.is_preview,
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
  };
  const { error } = input.id ? await store.from("podcast_episodes").update(row).eq("id", input.id) : await store.from("podcast_episodes").insert(row);
  if (error) {
    console.error("[admin/podcasts] save:", error.message);
    return { ok: false, error: error.code === "42P01" ? "migration" : "generic" };
  }
  refresh();
  return { ok: true };
}

export async function deleteEpisode(id: string): Promise<PodcastAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data: ep } = await store.from("podcast_episodes").select("audio_path").eq("id", id).maybeSingle();
  const { error } = await store.from("podcast_episodes").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  if (ep?.audio_path) await store.storage.from("courses").remove([ep.audio_path]);
  refresh();
  return { ok: true };
}

export type PodcastPlaylistInput = { id: string | null; title: string; title_en: string; cover_url: string | null; cover_video_url: string | null; episode_ids: string[]; is_available: boolean; sort_order: number };

export async function savePodcastPlaylist(input: PodcastPlaylistInput): Promise<PodcastAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const title = input.title.trim();
  if (!title) return { ok: false, error: "title" };
  const row = {
    title,
    title_en: input.title_en.trim() || null,
    cover_url: input.cover_url,
    cover_video_url: input.cover_video_url,
    episode_ids: [...new Set(input.episode_ids)],
    is_available: input.is_available,
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
  };
  const { error } = input.id ? await store.from("podcast_playlists").update(row).eq("id", input.id) : await store.from("podcast_playlists").insert(row);
  if (error) return { ok: false, error: error.code === "42P01" ? "migration" : "generic" };
  refresh();
  return { ok: true };
}

export async function deletePodcastPlaylist(id: string): Promise<PodcastAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("podcast_playlists").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}
