"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { parseLyrics } from "@/lib/music/lyrics";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { LifeArticleRow, LifeCategory, LifeChannelRow, LifePlaylistRow, LifeVideoRow } from "./types";
import { courseFiles } from "@/lib/media/store";

export type LifeAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}
function refresh() {
  revalidatePath("/admin/life");
  revalidatePath("/korea-life/life", "layout");
  revalidatePath("/korea-life");
}
const tags = (text: string) => [...new Set(text.split(/[,،\n]/).map((x) => x.trim().replace(/^#/, "")).filter(Boolean))].slice(0, 12);
function chapters(text: string) {
  const out: { t: number; title: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.trim().match(/^\[?(\d{1,2}(?::\d{1,2}){1,2})\]?\s*[-–—]?\s*(.+)$/);
    if (!m) continue;
    const t = m[1].split(":").reduce((acc, n) => acc * 60 + Number(n), 0);
    if (Number.isFinite(t)) out.push({ t, title: m[2].trim().slice(0, 120) });
  }
  return out.sort((a, b) => a.t - b.t).slice(0, 60);
}

/** "Title | https://…" (or just a URL) per line. */
function links(text: string) {
  const out: { title: string; url: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const [a, b] = line.includes("|") ? line.split("|").map((x) => x.trim()) : ["", line];
    const url = b || a;
    if (!/^https?:\/\/\S+$/i.test(url)) continue;
    out.push({ title: (a || url).slice(0, 120), url: url.slice(0, 500) });
  }
  return out.slice(0, 30);
}

export async function listLifeAdmin() {
  const store = await guard();
  const none = { ready: false, channels: [] as LifeChannelRow[], videos: [] as LifeVideoRow[], playlists: [] as LifePlaylistRow[], articles: [] as LifeArticleRow[] };
  if (!store) return none;
  const [c, v, p, a] = await Promise.all([
    store.from("life_channels").select("*").order("sort_order", { ascending: true }),
    store.from("life_videos").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    store.from("life_playlists").select("*").order("sort_order", { ascending: true }),
    store.from("life_articles").select("*").order("created_at", { ascending: false }),
  ]);
  if (c.error || v.error || p.error || a.error) return none;
  return { ready: true, channels: c.data as LifeChannelRow[], videos: v.data as LifeVideoRow[], playlists: p.data as LifePlaylistRow[], articles: a.data as LifeArticleRow[] };
}

export async function createLifeUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safe = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await courseFiles(store).createSignedUploadUrl(`life/${Date.now()}-${safe}`);
  return error || !data ? { ok: false } : { ok: true, bucket: "courses", path: data.path, token: data.token };
}

async function upsert(table: string, id: string | null, row: Record<string, unknown>): Promise<LifeAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = id ? await store.from(table).update(row).eq("id", id) : await store.from(table).insert(row);
  if (error) {
    console.error(`[admin/life] ${table}:`, error.message);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

export type LifeVideoInput = {
  id: string | null;
  channel_id: string;
  category: LifeCategory;
  title: string;
  title_en: string;
  description: string;
  description_en: string;
  tags_text: string;
  thumbnail_url: string | null;
  video_path: string | null;
  duration_seconds: number | null;
  transcript_text: string;
  chapters_text: string;
  links_text: string;
  is_new: boolean;
  is_featured: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};

export async function saveLifeVideo(i: LifeVideoInput): Promise<LifeAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  return upsert("life_videos", i.id, {
    channel_id: i.channel_id || null,
    category: i.category,
    title: i.title.trim(),
    title_en: i.title_en.trim() || null,
    description: i.description.trim() || null,
    description_en: i.description_en.trim() || null,
    tags: tags(i.tags_text),
    thumbnail_url: i.thumbnail_url,
    video_path: i.video_path,
    duration_seconds: i.duration_seconds ? Math.round(i.duration_seconds * 10) / 10 : null,
    transcript: parseLyrics(i.transcript_text),
    chapters: chapters(i.chapters_text),
    links: links(i.links_text),
    is_new: i.is_new,
    is_featured: i.is_featured,
    is_available: i.is_available,
    is_preview: i.is_preview,
    sort_order: Number.isFinite(i.sort_order) ? i.sort_order : 0,
  });
}

export async function deleteLifeVideo(id: string): Promise<LifeAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data } = await store.from("life_videos").select("video_path").eq("id", id).maybeSingle();
  const { error } = await store.from("life_videos").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  if (data?.video_path) await courseFiles(store).remove([data.video_path]);
  refresh();
  return { ok: true };
}

export type LifeChannelInput = { id: string | null; name: string; name_en: string; avatar_url: string | null; is_verified: boolean; sort_order: number };
export async function saveLifeChannel(i: LifeChannelInput): Promise<LifeAdminResult> {
  if (!i.name.trim()) return { ok: false, error: "title" };
  return upsert("life_channels", i.id, { name: i.name.trim(), name_en: i.name_en.trim() || null, avatar_url: i.avatar_url, is_verified: i.is_verified, sort_order: i.sort_order || 0 });
}

export type LifePlaylistInput = { id: string | null; title: string; title_en: string; subtitle: string; subtitle_en: string; cover_url: string | null; video_ids: string[]; is_guide: boolean; is_available: boolean; sort_order: number };
export async function saveLifePlaylist(i: LifePlaylistInput): Promise<LifeAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  // Only one playlist is the "Korean Life Guide".
  if (i.is_guide) await store.from("life_playlists").update({ is_guide: false }).eq("is_guide", true);
  return upsert("life_playlists", i.id, {
    title: i.title.trim(),
    title_en: i.title_en.trim() || null,
    subtitle: i.subtitle.trim() || null,
    subtitle_en: i.subtitle_en.trim() || null,
    cover_url: i.cover_url,
    video_ids: [...new Set(i.video_ids)],
    is_guide: i.is_guide,
    is_available: i.is_available,
    sort_order: i.sort_order || 0,
  });
}

export type LifeArticleInput = {
  id: string | null;
  category: LifeCategory;
  title: string;
  title_en: string;
  summary: string;
  summary_en: string;
  body: string;
  body_en: string;
  cover_url: string | null;
  minutes: string;
  is_featured: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};
export async function saveLifeArticle(i: LifeArticleInput): Promise<LifeAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  const words = i.body.trim().split(/\s+/).filter(Boolean).length;
  const given = Number(i.minutes);
  return upsert("life_articles", i.id, {
    category: i.category,
    title: i.title.trim(),
    title_en: i.title_en.trim() || null,
    summary: i.summary.trim() || null,
    summary_en: i.summary_en.trim() || null,
    body: i.body.trim() || null,
    body_en: i.body_en.trim() || null,
    cover_url: i.cover_url,
    // Reading time: what the admin typed, else ~200 words a minute.
    minutes: i.minutes.trim() && Number.isFinite(given) && given > 0 ? Math.round(given) : words ? Math.max(1, Math.round(words / 200)) : null,
    is_featured: i.is_featured,
    is_available: i.is_available,
    is_preview: i.is_preview,
    sort_order: i.sort_order || 0,
  });
}

export async function deleteLifeItem(kind: "channel" | "playlist" | "article", id: string): Promise<LifeAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from(kind === "channel" ? "life_channels" : kind === "article" ? "life_articles" : "life_playlists").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}
