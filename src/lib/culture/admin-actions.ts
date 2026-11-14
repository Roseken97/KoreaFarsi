"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { parseLyrics } from "@/lib/music/lyrics";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { CultureCategory, CultureChannelRow, CulturePlaylistRow, CultureVideoRow } from "./types";
import { courseFiles } from "@/lib/media/store";

export type CultureAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}
function refresh() {
  revalidatePath("/admin/culture");
  revalidatePath("/korea-life/culture", "layout");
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

export async function listCultureAdmin() {
  const store = await guard();
  const none = { ready: false, channels: [] as CultureChannelRow[], videos: [] as CultureVideoRow[], playlists: [] as CulturePlaylistRow[] };
  if (!store) return none;
  const [c, v, p] = await Promise.all([
    store.from("culture_channels").select("*").order("sort_order", { ascending: true }),
    store.from("culture_videos").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    store.from("culture_playlists").select("*").order("sort_order", { ascending: true }),
  ]);
  if (c.error || v.error || p.error) return none;
  return { ready: true, channels: c.data as CultureChannelRow[], videos: v.data as CultureVideoRow[], playlists: p.data as CulturePlaylistRow[] };
}

export async function createCultureUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safe = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await courseFiles(store).createSignedUploadUrl(`culture/${Date.now()}-${safe}`);
  return error || !data ? { ok: false } : { ok: true, bucket: "courses", path: data.path, token: data.token };
}

async function upsert(table: string, id: string | null, row: Record<string, unknown>): Promise<CultureAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = id ? await store.from(table).update(row).eq("id", id) : await store.from(table).insert(row);
  if (error) {
    console.error(`[admin/culture] ${table}:`, error.message);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

export type CultureVideoInput = {
  id: string | null;
  channel_id: string;
  category: CultureCategory;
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
  is_new: boolean;
  is_featured: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};

export async function saveCultureVideo(i: CultureVideoInput): Promise<CultureAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  return upsert("culture_videos", i.id, {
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
    is_new: i.is_new,
    is_featured: i.is_featured,
    is_available: i.is_available,
    is_preview: i.is_preview,
    sort_order: Number.isFinite(i.sort_order) ? i.sort_order : 0,
  });
}

export async function deleteCultureVideo(id: string): Promise<CultureAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data } = await store.from("culture_videos").select("video_path").eq("id", id).maybeSingle();
  const { error } = await store.from("culture_videos").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  if (data?.video_path) await courseFiles(store).remove([data.video_path]);
  refresh();
  return { ok: true };
}

export type CultureChannelInput = { id: string | null; name: string; name_en: string; avatar_url: string | null; is_verified: boolean; sort_order: number };
export async function saveCultureChannel(i: CultureChannelInput): Promise<CultureAdminResult> {
  if (!i.name.trim()) return { ok: false, error: "title" };
  return upsert("culture_channels", i.id, { name: i.name.trim(), name_en: i.name_en.trim() || null, avatar_url: i.avatar_url, is_verified: i.is_verified, sort_order: i.sort_order || 0 });
}

export type CulturePlaylistInput = { id: string | null; title: string; title_en: string; subtitle: string; subtitle_en: string; cover_url: string | null; video_ids: string[]; is_guide: boolean; is_available: boolean; sort_order: number };
export async function saveCulturePlaylist(i: CulturePlaylistInput): Promise<CultureAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  // Only one playlist is the "Korean Culture Guide".
  if (i.is_guide) await store.from("culture_playlists").update({ is_guide: false }).eq("is_guide", true);
  return upsert("culture_playlists", i.id, {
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

export async function deleteCultureItem(kind: "channel" | "playlist", id: string): Promise<CultureAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from(kind === "channel" ? "culture_channels" : "culture_playlists").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}
