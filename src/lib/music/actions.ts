"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isCreator } from "@/lib/preview";
import { courseFiles } from "@/lib/media/store";

const AUDIO_URL_TTL_SECONDS = 60 * 60 * 6;

/** A short-lived URL for one song's audio; signed-in learners only. */
export async function getTrackAudioUrl(trackId: string): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const preview = await isCreator();
  const reader = (preview ? supabaseAdmin() : null) ?? supabase;
  const { data: track } = await reader.from("music_tracks").select("audio_path, is_available, is_preview").eq("id", trackId).maybeSingle();
  if (!track?.audio_path || !(track.is_available || (preview && track.is_preview))) return null;
  const admin = supabaseAdmin();
  if (!admin) return null;
  const { data, error } = await courseFiles(admin).createSignedUrl(track.audio_path, AUDIO_URL_TTL_SECONDS);
  if (error || !data) {
    console.error("[music] sign:", error?.message);
    return null;
  }
  return data.signedUrl;
}

/** Adds or removes a favourite; resolves to the new state, or null when it couldn't be saved. */
export async function setMusicFavorite(trackId: string, on: boolean): Promise<boolean | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { error } = on
    ? await supabase.from("music_favorites").upsert({ user_id: auth.user.id, track_id: trackId })
    : await supabase.from("music_favorites").delete().eq("user_id", auth.user.id).eq("track_id", trackId);
  if (error) {
    console.error("[music] favorite:", error.message);
    return null;
  }
  return on;
}
