"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { parseLyrics } from "@/lib/music/lyrics";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { GuideKind, TravelCategory, TravelChannelRow, TravelDestinationRow, TravelGuideRow, TravelRegion, TravelTripRow, TravelVideoRow } from "./types";
import { courseFiles } from "@/lib/media/store";

export type TravelAdminResult = { ok: true } | { ok: false; error: "forbidden" | "title" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}
function refresh() {
  revalidatePath("/admin/travel");
  revalidatePath("/korea-life/travel", "layout");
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
const num = (v: string) => (v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v));

export async function listTravelAdmin() {
  const store = await guard();
  const none = { ready: false, channels: [] as TravelChannelRow[], destinations: [] as TravelDestinationRow[], videos: [] as TravelVideoRow[], guides: [] as TravelGuideRow[], trips: [] as TravelTripRow[] };
  if (!store) return none;
  const [c, d, v, g, t] = await Promise.all([
    store.from("travel_channels").select("*").order("sort_order", { ascending: true }),
    store.from("travel_destinations").select("*").order("sort_order", { ascending: true }),
    store.from("travel_videos").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    store.from("travel_guides").select("*").order("sort_order", { ascending: true }),
    store.from("travel_trips").select("*").order("sort_order", { ascending: true }),
  ]);
  if (c.error || d.error || v.error || g.error || t.error) return none;
  return { ready: true, channels: c.data as TravelChannelRow[], destinations: d.data as TravelDestinationRow[], videos: v.data as TravelVideoRow[], guides: g.data as TravelGuideRow[], trips: t.data as TravelTripRow[] };
}

export async function createTravelUploadTicket(fileName: string): Promise<{ ok: true; bucket: string; path: string; token: string } | { ok: false }> {
  const store = await guard();
  if (!store) return { ok: false };
  const safe = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const { data, error } = await courseFiles(store).createSignedUploadUrl(`travel/${Date.now()}-${safe}`);
  return error || !data ? { ok: false } : { ok: true, bucket: "courses", path: data.path, token: data.token };
}

export type TravelVideoInput = {
  id: string | null;
  channel_id: string;
  destination_id: string;
  category: TravelCategory;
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
  place_name: string;
  lat: string;
  lng: string;
  is_new: boolean;
  is_featured: boolean;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
};

async function upsert(table: string, id: string | null, row: Record<string, unknown>): Promise<TravelAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = id ? await store.from(table).update(row).eq("id", id) : await store.from(table).insert(row);
  if (error) {
    console.error(`[admin/travel] ${table}:`, error.message);
    return { ok: false, error: "generic" };
  }
  refresh();
  return { ok: true };
}

export async function saveTravelVideo(i: TravelVideoInput): Promise<TravelAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  const lat = num(i.lat);
  const lng = num(i.lng);
  return upsert("travel_videos", i.id, {
    channel_id: i.channel_id || null,
    destination_id: i.destination_id || null,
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
    place_name: i.place_name.trim() || null,
    lat: lat !== null && Math.abs(lat) <= 90 ? lat : null,
    lng: lng !== null && Math.abs(lng) <= 180 ? lng : null,
    is_new: i.is_new,
    is_featured: i.is_featured,
    is_available: i.is_available,
    is_preview: i.is_preview,
    sort_order: Number.isFinite(i.sort_order) ? i.sort_order : 0,
  });
}

export async function deleteTravelVideo(id: string): Promise<TravelAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data } = await store.from("travel_videos").select("video_path").eq("id", id).maybeSingle();
  const { error } = await store.from("travel_videos").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  if (data?.video_path) await courseFiles(store).remove([data.video_path]);
  refresh();
  return { ok: true };
}

export type TravelChannelInput = { id: string | null; name: string; name_en: string; avatar_url: string | null; is_verified: boolean; sort_order: number };
export async function saveTravelChannel(i: TravelChannelInput): Promise<TravelAdminResult> {
  if (!i.name.trim()) return { ok: false, error: "title" };
  return upsert("travel_channels", i.id, { name: i.name.trim(), name_en: i.name_en.trim() || null, avatar_url: i.avatar_url, is_verified: i.is_verified, sort_order: i.sort_order || 0 });
}

export type TravelDestinationInput = { id: string | null; name: string; name_en: string; country_code: string; region: TravelRegion; image_url: string | null; description: string; description_en: string; is_popular: boolean; sort_order: number };
export async function saveTravelDestination(i: TravelDestinationInput): Promise<TravelAdminResult> {
  if (!i.name.trim()) return { ok: false, error: "title" };
  const code = i.country_code.trim().toUpperCase();
  return upsert("travel_destinations", i.id, {
    name: i.name.trim(),
    name_en: i.name_en.trim() || null,
    country_code: /^[A-Z]{2}$/.test(code) ? code : null,
    region: i.region,
    image_url: i.image_url,
    description: i.description.trim() || null,
    description_en: i.description_en.trim() || null,
    is_popular: i.is_popular,
    sort_order: i.sort_order || 0,
  });
}

export type TravelGuideInput = { id: string | null; kind: GuideKind; destination_id: string; title: string; title_en: string; body: string; body_en: string; cover_url: string | null; is_available: boolean; sort_order: number };
export async function saveTravelGuide(i: TravelGuideInput): Promise<TravelAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  return upsert("travel_guides", i.id, { kind: i.kind, destination_id: i.destination_id || null, title: i.title.trim(), title_en: i.title_en.trim() || null, body: i.body.trim() || null, body_en: i.body_en.trim() || null, cover_url: i.cover_url, is_available: i.is_available, sort_order: i.sort_order || 0 });
}

export type TravelTripInput = { id: string | null; destination_id: string; title: string; title_en: string; subtitle: string; subtitle_en: string; cover_url: string | null; days: string; body: string; body_en: string; video_ids: string[]; is_available: boolean; sort_order: number };
export async function saveTravelTrip(i: TravelTripInput): Promise<TravelAdminResult> {
  if (!i.title.trim()) return { ok: false, error: "title" };
  const days = num(i.days);
  return upsert("travel_trips", i.id, {
    destination_id: i.destination_id || null,
    title: i.title.trim(),
    title_en: i.title_en.trim() || null,
    subtitle: i.subtitle.trim() || null,
    subtitle_en: i.subtitle_en.trim() || null,
    cover_url: i.cover_url,
    days: days && days > 0 ? Math.round(days) : null,
    body: i.body.trim() || null,
    body_en: i.body_en.trim() || null,
    video_ids: [...new Set(i.video_ids)],
    is_available: i.is_available,
    sort_order: i.sort_order || 0,
  });
}

export async function deleteTravelItem(kind: "channel" | "destination" | "guide" | "trip", id: string): Promise<TravelAdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const table = { channel: "travel_channels", destination: "travel_destinations", guide: "travel_guides", trip: "travel_trips" }[kind];
  const { error } = await store.from(table).delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  refresh();
  return { ok: true };
}
