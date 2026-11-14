"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { writeWithOptionalColumn } from "@/lib/supabase/missing-column";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseLyrics } from "./lyrics";
import type { MusicPlaylist, MusicTrack } from "./types";
import { courseFiles } from "@/lib/media/store";

export type MusicAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "migration" | "video" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}

function refresh() {
  revalidatePath("/admin/music");
  revalidatePath("/korea-life/music", "layout");
  revalidatePath("/korea-life");
}

/** Everything for the admin page; `ready` is false until migration 0043 has run. */
export async function listMusicAdmin(): Promise<{ ready: boolean; tracks: MusicTrack[]; playlists: MusicPlaylist[] }> {
  const store = await guard();
  if (!store) return { ready: false, tracks: [], playlists: [] };
  const [tracks, playlists] = await Promise.all([
    store.from("music_tracks").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    store.from("music_playlists").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
  ]);
  if (tracks.error || playlists.error) {
    console.error("[admin/music] list:", tracks.error?.message ?? playlists.error?.message);
    return { ready: false, tracks: [], playlists: [] };
  }
  return { ready: true, tracks: (tracks.data ?? []) as MusicTrack[], playlists: (playlists.data ?? []) as MusicPlaylist[] };
}

/** Signed upload into the private "courses" bucket under music/. */
export async function createAudioUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safeName = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await courseFiles(store).createSignedUploadUrl(`music/${Date.now()}-${safeName}`);
  if (error || !data) {
    console.error("[admin/music] upload ticket:", error?.message);
    return { ok: false };
  }
  return { ok: true, bucket: "courses", path: data.path, token: data.token };
}

/** A playable URL for an uploaded song, for the admin's timing tool. */
export async function getAdminAudioUrl(path: string): Promise<string | null> {
  const store = await guard();
  if (!store || !path.startsWith("music/")) return null;
  const { data } = await courseFiles(store).createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export type TrackInput = {
  id: string | null;
  title: string;
  title_fa: string;
  artist: string;
  genre: string;
  mood: string;
  cover_url: string | null;
  cover_video_url: string | null;
  audio_path: string | null;
  duration_seconds: number | null;
  lyrics_text: string;
  is_trending: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};

export async function saveTrack(input: TrackInput): Promise<MusicAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const title = input.title.trim();
  if (!title) return { ok: false, error: "title" };
  const row = {
    title,
    title_fa: input.title_fa.trim() || null,
    artist: input.artist.trim(),
    genre: input.genre.trim() || null,
    mood: input.mood.trim() || null,
    cover_url: input.cover_url,
    cover_video_url: input.cover_video_url,
    audio_path: input.audio_path,
    duration_seconds: input.duration_seconds ? Math.round(input.duration_seconds * 10) / 10 : null,
    lyrics: parseLyrics(input.lyrics_text),
    is_trending: input.is_trending,
    is_available: input.is_available,
    is_preview: input.is_preview,
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
  };
  const { error, needsMigration } = await writeWithOptionalColumn(row, "cover_video_url", (r) => (input.id ? store.from("music_tracks").update(r).eq("id", input.id) : store.from("music_tracks").insert(r)));
  if (needsMigration) return { ok: false, error: "video" };
  if (error) {
    console.error("[admin/music] save track:", error.message);
    return { ok: false, error: error.code === "42P01" ? "migration" : "generic" };
  }
  refresh();
  return { ok: true };
}

export async function deleteTrack(id: string): Promise<MusicAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data: track } = await store.from("music_tracks").select("audio_path").eq("id", id).maybeSingle();
  const { error } = await store.from("music_tracks").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  if (track?.audio_path) await courseFiles(store).remove([track.audio_path]);
  refresh();
  return { ok: true };
}

export type PlaylistInput = {
  id: string | null;
  title: string;
  title_en: string;
  cover_url: string | null;
  cover_video_url: string | null;
  track_ids: string[];
  is_available: boolean;
  sort_order: number;
};

export async function savePlaylist(input: PlaylistInput): Promise<MusicAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const title = input.title.trim();
  if (!title) return { ok: false, error: "title" };
  const row = {
    title,
    title_en: input.title_en.trim() || null,
    cover_url: input.cover_url,
    cover_video_url: input.cover_video_url,
    track_ids: [...new Set(input.track_ids)],
    is_available: input.is_available,
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
  };
  const { error, needsMigration } = await writeWithOptionalColumn(row, "cover_video_url", (r) => (input.id ? store.from("music_playlists").update(r).eq("id", input.id) : store.from("music_playlists").insert(r)));
  if (needsMigration) return { ok: false, error: "video" };
  if (error) {
    console.error("[admin/music] save playlist:", error.message);
    return { ok: false, error: error.code === "42P01" ? "migration" : "generic" };
  }
  refresh();
  return { ok: true };
}

export async function deletePlaylist(id: string): Promise<MusicAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("music_playlists").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}
