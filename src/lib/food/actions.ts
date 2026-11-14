"use server";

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
export async function getFoodVideoUrl(videoId: string, download = false): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const { userId } = await me();
  if (!userId) return null;
  const preview = await isCreator();
  const { data: v } = await admin.from("food_videos").select("video_path, is_available, is_preview, title").eq("id", videoId).maybeSingle();
  if (!v?.video_path || !(v.is_available || (preview && v.is_preview))) return null;
  const ext = (v.video_path.split(".").pop() ?? "mp4").slice(0, 5);
  const { data } = await courseFiles(admin).createSignedUrl(v.video_path, download ? 600 : 60 * 60 * 6, download ? { download: `${String(v.title).slice(0, 60)}.${ext}` } : undefined);
  return data?.signedUrl ?? null;
}

/** Counts one view (called once per page open). */
export async function addFoodView(videoId: string): Promise<void> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return;
  await admin.rpc("food_add_view", { vid: videoId });
}

/** value 1 = like, -1 = dislike, 0 = clear. */
export async function setFoodReaction(videoId: string, value: 1 | -1 | 0): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = value === 0 ? await supabase.from("food_reactions").delete().eq("user_id", userId).eq("video_id", videoId) : await supabase.from("food_reactions").upsert({ user_id: userId, video_id: videoId, value });
  return !error;
}

export async function setFoodSave(videoId: string, on: boolean): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = on ? await supabase.from("food_saves").upsert({ user_id: userId, video_id: videoId }) : await supabase.from("food_saves").delete().eq("user_id", userId).eq("video_id", videoId);
  return !error;
}

export async function setFoodSubscription(channelId: string, on: boolean): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = on ? await supabase.from("food_subscriptions").upsert({ user_id: userId, channel_id: channelId }) : await supabase.from("food_subscriptions").delete().eq("user_id", userId).eq("channel_id", channelId);
  return !error;
}
