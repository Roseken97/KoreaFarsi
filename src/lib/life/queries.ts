import "server-only";
import { cache } from "react";
import { getAdminUser } from "@/lib/admin";
import type { LyricLine } from "@/lib/music/types";
import type { Chapter } from "@/lib/podcast/types";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { LifeArticle, LifeArticleRow, LifeChannelRow, LifeComment, LifeData, LifeLink, LifePlaylistRow, LifeVideo, LifeVideoRow } from "./types";

const lines = (v: unknown): LyricLine[] =>
  Array.isArray(v) ? v.filter((l): l is Record<string, unknown> => !!l && typeof l === "object").map((l) => ({ t: typeof l.t === "number" ? l.t : null, ko: String(l.ko ?? ""), fa: String(l.fa ?? "") })) : [];
const chapters = (v: unknown): Chapter[] =>
  Array.isArray(v) ? v.filter((c): c is Record<string, unknown> => !!c && typeof c === "object" && typeof c.t === "number").map((c) => ({ t: c.t as number, title: String(c.title ?? "") })) : [];

const links = (v: unknown): LifeLink[] =>
  Array.isArray(v) ? v.filter((c): c is Record<string, unknown> => !!c && typeof c === "object" && typeof c.url === "string").map((c) => ({ title: String(c.title ?? c.url), url: String(c.url) })) : [];

/** Everything the life pages show; no storage paths reach the browser. Empty until migration 0051. */
export const getLifeData = cache(async function getLifeData(): Promise<LifeData> {
  const empty: LifeData = { channels: [], videos: [], articles: [], savedArticles: [], playlists: [], lists: [], liked: [], saved: [], subscribed: [], signedIn: false, isAdmin: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const supabase = await createClient();
  const [preview, adminUser, auth] = await Promise.all([isCreator(), getAdminUser(), supabase.auth.getUser()]);
  const userId = auth.data.user?.id ?? null;

  const vq = admin.from("life_videos").select("*");
  const aq = admin.from("life_articles").select("*");
  const [ch, vi, pl, st, cs, ar, as] = await Promise.all([
    admin.from("life_channels").select("*").order("sort_order", { ascending: true }),
    (preview ? vq.or("is_available.eq.true,is_preview.eq.true") : vq.eq("is_available", true)).order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    admin.from("life_playlists").select("*").eq("is_available", true).order("sort_order", { ascending: true }),
    admin.from("life_stats").select("video_id, likes, saves, comments"),
    admin.from("life_channel_stats").select("channel_id, subscribers"),
    (preview ? aq.or("is_available.eq.true,is_preview.eq.true") : aq.eq("is_available", true)).order("created_at", { ascending: false }),
    admin.from("life_article_stats").select("article_id, saves"),
  ]);
  if (vi.error) {
    console.error("[life] videos:", vi.error.message);
    return { ...empty, signedIn: !!userId };
  }
  const stat = new Map((st.data ?? []).map((s) => [s.video_id as string, s as { likes: number; saves: number; comments: number }]));
  const subs = new Map((cs.data ?? []).map((s) => [s.channel_id as string, Number(s.subscribers)]));
  const artSaves = new Map((as.data ?? []).map((s) => [s.article_id as string, Number(s.saves)]));

  const data: LifeData = {
    channels: ((ch.data ?? []) as LifeChannelRow[]).map((c) => ({ id: c.id, name: c.name, name_en: c.name_en, avatar_url: c.avatar_url, is_verified: c.is_verified, subscribers: subs.get(c.id) ?? 0 })),
    videos: ((vi.data ?? []) as LifeVideoRow[]).map(
      (v): LifeVideo => ({
        id: v.id,
        channel_id: v.channel_id,
        category: v.category,
        title: v.title,
        title_en: v.title_en,
        description: v.description,
        description_en: v.description_en,
        tags: v.tags ?? [],
        thumbnail_url: v.thumbnail_url,
        duration_seconds: v.duration_seconds === null ? null : Number(v.duration_seconds),
        transcript: lines(v.transcript),
        chapters: chapters(v.chapters),
        links: links(v.links),
        views: v.views ?? 0,
        likes: stat.get(v.id)?.likes ?? 0,
        saves: stat.get(v.id)?.saves ?? 0,
        comments: stat.get(v.id)?.comments ?? 0,
        is_new: v.is_new,
        is_featured: v.is_featured,
        created_at: v.created_at,
      }),
    ),
    articles: ((ar.data ?? []) as LifeArticleRow[]).map(
      (a): LifeArticle => ({
        id: a.id,
        category: a.category,
        title: a.title,
        title_en: a.title_en,
        summary: a.summary,
        summary_en: a.summary_en,
        body: a.body,
        body_en: a.body_en,
        cover_url: a.cover_url,
        minutes: a.minutes,
        views: a.views ?? 0,
        saves: artSaves.get(a.id) ?? 0,
        is_featured: a.is_featured,
        created_at: a.created_at,
      }),
    ),
    savedArticles: [],
    playlists: ((pl.data ?? []) as LifePlaylistRow[]).map((p) => ({ id: p.id, title: p.title, title_en: p.title_en, subtitle: p.subtitle, subtitle_en: p.subtitle_en, cover_url: p.cover_url, video_ids: p.video_ids ?? [], is_guide: p.is_guide })),
    lists: [],
    liked: [],
    saved: [],
    subscribed: [],
    signedIn: !!userId,
    isAdmin: !!adminUser,
  };
  if (userId) {
    const [l, s, c, u, sa] = await Promise.all([
      supabase.from("life_likes").select("video_id").eq("user_id", userId),
      supabase.from("life_saves").select("video_id").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("life_subscriptions").select("channel_id").eq("user_id", userId),
      supabase.from("life_user_lists").select("id, title, video_ids").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("life_article_saves").select("article_id").eq("user_id", userId).order("created_at", { ascending: false }),
    ]);
    data.savedArticles = (sa.data ?? []).map((x) => x.article_id as string);
    data.liked = (l.data ?? []).map((x) => x.video_id as string);
    data.saved = (s.data ?? []).map((x) => x.video_id as string);
    data.subscribed = (c.data ?? []).map((x) => x.channel_id as string);
    data.lists = (u.data ?? []).map((x) => ({ id: x.id as string, title: x.title as string, video_ids: (x.video_ids as string[] | null) ?? [] }));
  }
  return data;
});

export async function getLifeComments(videoId: string): Promise<LifeComment[]> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return [];
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await admin.from("life_comments").select("id, body, created_at, user_id").eq("video_id", videoId).order("created_at", { ascending: false }).limit(100);
  if (error || !data) return [];
  const ids = [...new Set(data.map((c) => c.user_id as string))];
  const { data: profiles } = ids.length ? await admin.from("profiles").select("id, name").in("id", ids) : { data: [] };
  const names = new Map((profiles ?? []).map((p) => [p.id as string, (p.name as string | null) ?? ""]));
  return data.map((c) => ({ id: c.id as string, body: c.body as string, created_at: c.created_at as string, author: names.get(c.user_id as string) || "—", mine: c.user_id === auth.user?.id }));
}
