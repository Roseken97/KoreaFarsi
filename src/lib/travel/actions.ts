"use server";

import { getAdminUser } from "@/lib/admin";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { PlanItem } from "./types";
import { courseFiles } from "@/lib/media/store";

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

/** Short-lived video URL for signed-in learners; `download` adds a save-as filename. */
export async function getTravelVideoUrl(videoId: string, download = false): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const { userId } = await me();
  if (!userId) return null;
  const preview = await isCreator();
  const { data: v } = await admin.from("travel_videos").select("video_path, is_available, is_preview, title").eq("id", videoId).maybeSingle();
  if (!v?.video_path || !(v.is_available || (preview && v.is_preview))) return null;
  const ext = (v.video_path.split(".").pop() ?? "mp4").slice(0, 5);
  const { data } = await courseFiles(admin).createSignedUrl(v.video_path, download ? 600 : 60 * 60 * 6, download ? { download: `${String(v.title).slice(0, 60)}.${ext}` } : undefined);
  return data?.signedUrl ?? null;
}

export async function addTravelView(videoId: string): Promise<void> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return;
  await admin.rpc("travel_add_view", { vid: videoId });
}

type Toggle = "travel_likes" | "travel_saves";
async function toggleRow(table: Toggle | "travel_subscriptions" | "travel_favorites", key: string, id: string, on: boolean) {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = on ? await supabase.from(table).upsert({ user_id: userId, [key]: id }) : await supabase.from(table).delete().eq("user_id", userId).eq(key, id);
  return !error;
}
export async function setTravelLike(videoId: string, on: boolean) {
  return toggleRow("travel_likes", "video_id", videoId, on);
}
export async function setTravelSave(videoId: string, on: boolean) {
  return toggleRow("travel_saves", "video_id", videoId, on);
}
export async function setTravelSubscription(channelId: string, on: boolean) {
  return toggleRow("travel_subscriptions", "channel_id", channelId, on);
}
export async function setTravelFavorite(destinationId: string, on: boolean) {
  return toggleRow("travel_favorites", "destination_id", destinationId, on);
}

export async function addTravelComment(videoId: string, body: string): Promise<{ id: string; created_at: string } | null> {
  const text = body.trim().slice(0, 1000);
  if (!text) return null;
  const { supabase, userId } = await me();
  if (!userId) return null;
  const { data, error } = await supabase.from("travel_comments").insert({ video_id: videoId, user_id: userId, body: text }).select("id, created_at").single();
  return error || !data ? null : { id: data.id as string, created_at: data.created_at as string };
}

/** Authors delete their own comments; admins can delete any. */
export async function deleteTravelComment(commentId: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  if (await getAdminUser()) return !(await supabaseAdmin()!.from("travel_comments").delete().eq("id", commentId)).error;
  return !(await supabase.from("travel_comments").delete().eq("id", commentId).eq("user_id", userId)).error;
}

export type PlanInput = { title: string; destination_id: string | null; start_date: string | null; end_date: string | null; items: PlanItem[]; video_ids: string[]; notes: string | null };

function cleanPlan(p: PlanInput) {
  const date = (d: string | null) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null);
  return {
    title: p.title.trim().slice(0, 80) || "—",
    destination_id: p.destination_id || null,
    start_date: date(p.start_date),
    end_date: date(p.end_date),
    items: p.items.slice(0, 200).map((i) => ({ id: String(i.id).slice(0, 40), day: typeof i.day === "number" && i.day > 0 && i.day < 100 ? Math.round(i.day) : null, text: String(i.text).slice(0, 300), done: !!i.done })),
    video_ids: [...new Set(p.video_ids)].slice(0, 100),
    notes: p.notes?.slice(0, 4000) || null,
  };
}

export async function createTravelPlan(p: PlanInput): Promise<{ id: string } | null> {
  const { supabase, userId } = await me();
  if (!userId) return null;
  const { data, error } = await supabase.from("travel_plans").insert({ user_id: userId, ...cleanPlan(p) }).select("id").single();
  return error || !data ? null : { id: data.id as string };
}

export async function updateTravelPlan(id: string, p: PlanInput): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  return !(await supabase.from("travel_plans").update(cleanPlan(p)).eq("id", id).eq("user_id", userId)).error;
}

export async function deleteTravelPlan(id: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  return !(await supabase.from("travel_plans").delete().eq("id", id).eq("user_id", userId)).error;
}
