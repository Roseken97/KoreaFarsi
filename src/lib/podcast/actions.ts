"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isCreator } from "@/lib/preview";

const AUDIO_URL_TTL_SECONDS = 60 * 60 * 6;

/** A short-lived audio URL — for free episodes, bought premium ones, and admins. */
export async function getPodcastAudioUrl(episodeId: string): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const preview = await isCreator();
  const { data: ep } = await admin.from("podcast_episodes").select("audio_path, is_available, is_preview, is_premium, product_id").eq("id", episodeId).maybeSingle();
  if (!ep?.audio_path || !(ep.is_available || (preview && ep.is_preview))) return null;
  if (ep.is_premium && !preview) {
    if (!ep.product_id) return null;
    const { data: owned } = await supabase.from("user_library").select("id").eq("user_id", auth.user.id).eq("product_id", ep.product_id).maybeSingle();
    if (!owned) return null;
  }
  const { data, error } = await admin.storage.from("courses").createSignedUrl(ep.audio_path, AUDIO_URL_TTL_SECONDS);
  if (error || !data) {
    console.error("[podcast] sign:", error?.message);
    return null;
  }
  return data.signedUrl;
}

async function react(table: "podcast_likes" | "podcast_saves", episodeId: string, on: boolean): Promise<boolean | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { error } = on
    ? await supabase.from(table).upsert({ user_id: auth.user.id, episode_id: episodeId })
    : await supabase.from(table).delete().eq("user_id", auth.user.id).eq("episode_id", episodeId);
  if (error) {
    console.error(`[podcast] ${table}:`, error.message);
    return null;
  }
  return on;
}

export async function setPodcastLike(episodeId: string, on: boolean) {
  return react("podcast_likes", episodeId, on);
}

/** Saves double as the learner's "Saved" playlist (and the player's heart). */
export async function setPodcastSave(episodeId: string, on: boolean) {
  return react("podcast_saves", episodeId, on);
}
