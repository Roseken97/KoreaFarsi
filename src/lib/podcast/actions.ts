"use server";

import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isCreator } from "@/lib/preview";
import { courseFiles } from "@/lib/media/store";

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
  const { data, error } = await courseFiles(admin).createSignedUrl(ep.audio_path, AUDIO_URL_TTL_SECONDS);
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

/** Download link for a free (non-premium) episode only; paid episodes stream but aren't handed out as files. */
export async function getPodcastDownloadUrl(episodeId: string): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: ep } = await admin.from("podcast_episodes").select("audio_path, is_available, is_premium, is_free, show_id, title").eq("id", episodeId).maybeSingle();
  if (!ep?.audio_path || !ep.is_available || ep.is_premium) return null;
  if (ep.show_id && !ep.is_free) {
    const { data: show } = await admin.from("podcast_shows").select("is_premium").eq("id", ep.show_id).maybeSingle();
    if (show?.is_premium) return null;
  }
  const ext = (ep.audio_path.split(".").pop() ?? "mp3").slice(0, 5);
  const { data } = await courseFiles(admin).createSignedUrl(ep.audio_path, 60 * 10, { download: `${String(ep.title).slice(0, 60)}.${ext}` });
  return data?.signedUrl ?? null;
}

async function uid() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

export async function setShowFollow(showId: string, on: boolean): Promise<boolean | null> {
  const { supabase, userId } = await uid();
  if (!userId) return null;
  const { error } = on ? await supabase.from("podcast_follows").upsert({ user_id: userId, show_id: showId }) : await supabase.from("podcast_follows").delete().eq("user_id", userId).eq("show_id", showId);
  return error ? null : on;
}

export async function addPodcastComment(episodeId: string, body: string): Promise<{ id: string; created_at: string } | null> {
  const text = body.trim().slice(0, 1000);
  if (!text) return null;
  const { supabase, userId } = await uid();
  if (!userId) return null;
  const { data, error } = await supabase.from("podcast_comments").insert({ episode_id: episodeId, user_id: userId, body: text }).select("id, created_at").single();
  if (error || !data) {
    console.error("[podcast] comment:", error?.message);
    return null;
  }
  return { id: data.id as string, created_at: data.created_at as string };
}

/** Authors delete their own comments; admins can delete any. */
export async function deletePodcastComment(commentId: string): Promise<boolean> {
  const { supabase, userId } = await uid();
  if (!userId) return false;
  const { getAdminUser } = await import("@/lib/admin");
  if (await getAdminUser()) {
    const { error } = await supabaseAdmin()!.from("podcast_comments").delete().eq("id", commentId);
    return !error;
  }
  const { error } = await supabase.from("podcast_comments").delete().eq("id", commentId).eq("user_id", userId);
  return !error;
}

export async function createUserPlaylist(title: string, episodeIds: string[] = []): Promise<{ id: string } | null> {
  const name = title.trim().slice(0, 80);
  if (!name) return null;
  const { supabase, userId } = await uid();
  if (!userId) return null;
  const { data, error } = await supabase.from("podcast_user_playlists").insert({ user_id: userId, title: name, episode_ids: episodeIds }).select("id").single();
  return error || !data ? null : { id: data.id as string };
}

export async function updateUserPlaylist(id: string, patch: { title?: string; episode_ids?: string[] }): Promise<boolean> {
  const { supabase, userId } = await uid();
  if (!userId) return false;
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row.title = patch.title.trim().slice(0, 80);
  if (patch.episode_ids) row.episode_ids = [...new Set(patch.episode_ids)];
  const { error } = await supabase.from("podcast_user_playlists").update(row).eq("id", id).eq("user_id", userId);
  return !error;
}

export async function deleteUserPlaylist(id: string): Promise<boolean> {
  const { supabase, userId } = await uid();
  if (!userId) return false;
  const { error } = await supabase.from("podcast_user_playlists").delete().eq("id", id).eq("user_id", userId);
  return !error;
}
