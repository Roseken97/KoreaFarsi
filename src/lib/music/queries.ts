import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { LyricLine, MusicPlaylist, MusicTrack } from "./types";

function cleanLyrics(v: unknown): LyricLine[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((l): l is Record<string, unknown> => !!l && typeof l === "object")
    .map((l) => ({ t: typeof l.t === "number" ? l.t : null, ko: String(l.ko ?? ""), fa: String(l.fa ?? "") }));
}

/** Every published song (plus Preview ones for admins); empty until migration 0043 has run. */
export const getMusicTracks = cache(async function getMusicTracks(includeHidden: boolean = false): Promise<MusicTrack[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = (includeHidden ? supabaseAdmin() : null) ?? (await createClient());
  let query = supabase.from("music_tracks").select("*");
  query = includeHidden ? query.or("is_available.eq.true,is_preview.eq.true") : query.eq("is_available", true);
  const { data, error } = await query.order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) {
    console.error("[music] tracks:", error.message);
    return [];
  }
  return (data ?? []).map((r) => ({ ...(r as MusicTrack), lyrics: cleanLyrics((r as { lyrics: unknown }).lyrics) }));
});

export const getMusicPlaylists = cache(async function getMusicPlaylists(): Promise<MusicPlaylist[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("music_playlists").select("*").eq("is_available", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) {
    console.error("[music] playlists:", error.message);
    return [];
  }
  return (data ?? []) as MusicPlaylist[];
});

/** Ids of the signed-in learner's favourite songs. */
export async function getMusicFavorites(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase.from("music_favorites").select("track_id").order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []).map((r) => r.track_id as string);
}
