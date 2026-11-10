import "server-only";
import { cache } from "react";
import type { LyricLine } from "@/lib/music/types";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { FoodChannelRow, FoodData, FoodPlaylistRow, FoodTopicRow, FoodVideo, FoodVideoRow } from "./types";

function lines(v: unknown): LyricLine[] {
  if (!Array.isArray(v)) return [];
  return v.filter((l): l is Record<string, unknown> => !!l && typeof l === "object").map((l) => ({ t: typeof l.t === "number" ? l.t : null, ko: String(l.ko ?? ""), fa: String(l.fa ?? "") }));
}

/** Everything the food pages show (service role for counts; no storage paths reach the browser). Empty until migration 0047. */
export const getFoodData = cache(async function getFoodData(): Promise<FoodData> {
  const empty: FoodData = { channels: [], topics: [], videos: [], playlists: [], reactions: {}, saved: [], subscribed: [], signedIn: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const supabase = await createClient();
  const [preview, auth] = await Promise.all([isCreator(), supabase.auth.getUser()]);
  const userId = auth.data.user?.id ?? null;

  const vq = admin.from("food_videos").select("*");
  const [channels, topics, videos, playlists, stats, chStats] = await Promise.all([
    admin.from("food_channels").select("*").order("sort_order", { ascending: true }),
    admin.from("food_topics").select("*").order("sort_order", { ascending: true }),
    (preview ? vq.or("is_available.eq.true,is_preview.eq.true") : vq.eq("is_available", true)).order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    admin.from("food_playlists").select("*").eq("is_available", true).order("sort_order", { ascending: true }),
    admin.from("food_stats").select("video_id, likes, saves"),
    admin.from("food_channel_stats").select("channel_id, subscribers"),
  ]);
  if (videos.error) {
    console.error("[food] videos:", videos.error.message);
    return { ...empty, signedIn: !!userId };
  }
  const stat = new Map((stats.data ?? []).map((s) => [s.video_id as string, s as { likes: number; saves: number }]));
  const subs = new Map((chStats.data ?? []).map((s) => [s.channel_id as string, Number(s.subscribers)]));

  const data: FoodData = {
    channels: ((channels.data ?? []) as FoodChannelRow[]).map((c) => ({ id: c.id, name: c.name, name_en: c.name_en, avatar_url: c.avatar_url, description: c.description, is_verified: c.is_verified, subscribers: subs.get(c.id) ?? 0 })),
    topics: ((topics.data ?? []) as FoodTopicRow[]).map((t) => ({ id: t.id, title: t.title, title_en: t.title_en, image_url: t.image_url })),
    videos: ((videos.data ?? []) as FoodVideoRow[]).map(
      (v): FoodVideo => ({
        id: v.id,
        channel_id: v.channel_id,
        topic_id: v.topic_id,
        category: v.category,
        title: v.title,
        title_en: v.title_en,
        description: v.description,
        description_en: v.description_en,
        tags: v.tags ?? [],
        thumbnail_url: v.thumbnail_url,
        duration_seconds: v.duration_seconds === null ? null : Number(v.duration_seconds),
        transcript: lines(v.transcript),
        views: v.views ?? 0,
        likes: stat.get(v.id)?.likes ?? 0,
        saves: stat.get(v.id)?.saves ?? 0,
        is_new: v.is_new,
        is_featured: v.is_featured,
        created_at: v.created_at,
      }),
    ),
    playlists: ((playlists.data ?? []) as FoodPlaylistRow[]).map((p) => ({ id: p.id, title: p.title, title_en: p.title_en, cover_url: p.cover_url, video_ids: p.video_ids ?? [] })),
    reactions: {},
    saved: [],
    subscribed: [],
    signedIn: !!userId,
  };
  if (userId) {
    const [r, s, c] = await Promise.all([
      supabase.from("food_reactions").select("video_id, value").eq("user_id", userId),
      supabase.from("food_saves").select("video_id").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("food_subscriptions").select("channel_id").eq("user_id", userId),
    ]);
    for (const row of r.data ?? []) data.reactions[row.video_id as string] = row.value === -1 ? -1 : 1;
    data.saved = (s.data ?? []).map((x) => x.video_id as string);
    data.subscribed = (c.data ?? []).map((x) => x.channel_id as string);
  }
  return data;
});
