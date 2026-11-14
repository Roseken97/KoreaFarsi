"use server";

import { getAdminUser } from "@/lib/admin";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { courseFiles } from "@/lib/media/store";

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

/** Short-lived video URL for signed-in learners; `download` adds a save-as filename. */
export async function getCultureVideoUrl(videoId: string, download = false): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const { userId } = await me();
  if (!userId) return null;
  const preview = await isCreator();
  const { data: v } = await admin.from("culture_videos").select("video_path, is_available, is_preview, title").eq("id", videoId).maybeSingle();
  if (!v?.video_path || !(v.is_available || (preview && v.is_preview))) return null;
  const ext = (v.video_path.split(".").pop() ?? "mp4").slice(0, 5);
  const { data } = await courseFiles(admin).createSignedUrl(v.video_path, download ? 600 : 60 * 60 * 6, download ? { download: `${String(v.title).slice(0, 60)}.${ext}` } : undefined);
  return data?.signedUrl ?? null;
}

export async function addCultureView(videoId: string): Promise<void> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return;
  await admin.rpc("culture_add_view", { vid: videoId });
}

async function toggleRow(table: "culture_likes" | "culture_saves" | "culture_subscriptions", key: string, id: string, on: boolean) {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = on ? await supabase.from(table).upsert({ user_id: userId, [key]: id }) : await supabase.from(table).delete().eq("user_id", userId).eq(key, id);
  return !error;
}
export async function setCultureLike(videoId: string, on: boolean) {
  return toggleRow("culture_likes", "video_id", videoId, on);
}
export async function setCultureSave(videoId: string, on: boolean) {
  return toggleRow("culture_saves", "video_id", videoId, on);
}
export async function setCultureSubscription(channelId: string, on: boolean) {
  return toggleRow("culture_subscriptions", "channel_id", channelId, on);
}

export async function addCultureComment(videoId: string, body: string): Promise<{ id: string; created_at: string } | null> {
  const text = body.trim().slice(0, 1000);
  if (!text) return null;
  const { supabase, userId } = await me();
  if (!userId) return null;
  const { data, error } = await supabase.from("culture_comments").insert({ video_id: videoId, user_id: userId, body: text }).select("id, created_at").single();
  return error || !data ? null : { id: data.id as string, created_at: data.created_at as string };
}

/** Authors delete their own comments; admins can delete any. */
export async function deleteCultureComment(commentId: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  if (await getAdminUser()) return !(await supabaseAdmin()!.from("culture_comments").delete().eq("id", commentId)).error;
  return !(await supabase.from("culture_comments").delete().eq("id", commentId).eq("user_id", userId)).error;
}

/** A learner's own playlist ("Add to Playlist"). */
export async function createCultureList(title: string, videoIds: string[]): Promise<string | null> {
  const { supabase, userId } = await me();
  if (!userId) return null;
  const { data, error } = await supabase
    .from("culture_user_lists")
    .insert({ user_id: userId, title: title.trim().slice(0, 80) || "—", video_ids: [...new Set(videoIds)].slice(0, 300) })
    .select("id")
    .single();
  return error || !data ? null : (data.id as string);
}
export async function updateCultureList(id: string, title: string, videoIds: string[]): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = await supabase
    .from("culture_user_lists")
    .update({ title: title.trim().slice(0, 80) || "—", video_ids: [...new Set(videoIds)].slice(0, 300) })
    .eq("id", id)
    .eq("user_id", userId);
  return !error;
}
export async function deleteCultureList(id: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  return !(await supabase.from("culture_user_lists").delete().eq("id", id).eq("user_id", userId)).error;
}
