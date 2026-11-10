import "server-only";
import { cache } from "react";
import { getAdminUser } from "@/lib/admin";
import type { LyricLine } from "@/lib/music/types";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Chapter, PodcastComment, PodcastEpisode, PodcastEpisodeRow, PodcastPlaylist, PodcastShow, PodcastShowRow, ProductOffer, UserPodcastPlaylist } from "./types";

function cleanLines(v: unknown): LyricLine[] {
  if (!Array.isArray(v)) return [];
  return v.filter((l): l is Record<string, unknown> => !!l && typeof l === "object").map((l) => ({ t: typeof l.t === "number" ? l.t : null, ko: String(l.ko ?? ""), fa: String(l.fa ?? "") }));
}
function cleanChapters(v: unknown): Chapter[] {
  if (!Array.isArray(v)) return [];
  return v.filter((c): c is Record<string, unknown> => !!c && typeof c === "object" && typeof c.t === "number").map((c) => ({ t: c.t as number, title: String(c.title ?? "") }));
}

export type PodcastData = {
  shows: PodcastShow[];
  episodes: PodcastEpisode[];
  playlists: PodcastPlaylist[];
  userPlaylists: UserPodcastPlaylist[];
  liked: string[];
  saved: string[];
  followed: string[];
  isAdmin: boolean;
};

/**
 * Everything the podcast pages show, read with the service role (media paths and transcripts aren't readable by
 * learners) and trimmed per learner: never a media path, and the transcript only where they may play the episode.
 * Parts whose migration hasn't run yet (0045/0046) come back empty instead of failing.
 */
export const getPodcastData = cache(async function getPodcastData(): Promise<PodcastData> {
  const empty: PodcastData = { shows: [], episodes: [], playlists: [], userPlaylists: [], liked: [], saved: [], followed: [], isAdmin: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const supabase = await createClient();
  const [preview, adminUser, auth] = await Promise.all([isCreator(), getAdminUser(), supabase.auth.getUser()]);
  const userId = auth.data.user?.id ?? null;

  const [showsRes, epsRes, statsRes, listsRes, ownedRes] = await Promise.all([
    (preview ? admin.from("podcast_shows").select("*").or("is_available.eq.true,is_preview.eq.true") : admin.from("podcast_shows").select("*").eq("is_available", true)).order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    (preview ? admin.from("podcast_episodes").select("*").or("is_available.eq.true,is_preview.eq.true") : admin.from("podcast_episodes").select("*").eq("is_available", true)).order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    admin.from("podcast_stats").select("episode_id, likes, saves"),
    admin.from("podcast_playlists").select("*").eq("is_available", true).order("sort_order", { ascending: true }),
    userId ? supabase.from("user_library").select("product_id").eq("user_id", userId) : Promise.resolve({ data: [] as { product_id: string }[] }),
  ]);
  if (epsRes.error) {
    console.error("[podcast] episodes:", epsRes.error.message);
    return empty;
  }
  const showRows = (showsRes.error ? [] : showsRes.data ?? []) as PodcastShowRow[];
  const epRows = (epsRes.data ?? []) as PodcastEpisodeRow[];
  const owned = new Set((ownedRes.data ?? []).map((r) => r.product_id as string));

  const productIds = [...new Set([...showRows.map((s) => s.product_id), ...epRows.map((e) => e.product_id)].filter((x): x is string => !!x))];
  const { data: products } = productIds.length ? await admin.from("products").select("id, slug, price, compare_at_prices, is_available, is_coming_soon").in("id", productIds) : { data: [] };
  const offers = new Map<string, ProductOffer>(
    (products ?? []).map((p) => {
      const compare = Number(Object.values((p.compare_at_prices ?? {}) as Record<string, number>)[0]) || 0;
      return [p.id as string, { slug: p.slug as string, price: Number(p.price), compare_at: compare > Number(p.price) ? compare : null, available: Boolean(p.is_available) && !p.is_coming_soon }];
    }),
  );
  const unlocked = (productId: string | null) => preview || (!!productId && owned.has(productId));

  const shows: PodcastShow[] = showRows.map((s) => ({
    id: s.id,
    title: s.title,
    title_en: s.title_en,
    host: s.host,
    host_image_url: s.host_image_url,
    description: s.description,
    description_en: s.description_en,
    category: s.category,
    cover_url: s.cover_url,
    cover_video_url: s.cover_video_url,
    banner_url: s.banner_url,
    tags: s.tags ?? [],
    is_premium: s.is_premium,
    is_verified: s.is_verified,
    is_featured: s.is_featured,
    locked: s.is_premium && !unlocked(s.product_id),
    product: s.product_id ? (offers.get(s.product_id) ?? null) : null,
  }));
  const showById = new Map(showRows.map((s) => [s.id, s]));
  const stat = new Map((statsRes.data ?? []).map((r) => [r.episode_id as string, r as { likes: number; saves: number }]));

  const episodes: PodcastEpisode[] = epRows
    // Episodes of a hidden show stay hidden (unless shows couldn't be read yet).
    .filter((e) => !e.show_id || showById.has(e.show_id) || !!showsRes.error)
    .map((e) => {
      const show = e.show_id ? showById.get(e.show_id) : undefined;
      const lockedByEpisode = e.is_premium && !unlocked(e.product_id);
      const lockedByShow = !!show?.is_premium && !e.is_free && !unlocked(show.product_id);
      const locked = lockedByEpisode || lockedByShow;
      const productId = e.is_premium ? e.product_id : (show?.product_id ?? null);
      return {
        id: e.id,
        show_id: e.show_id ?? null,
        number: e.number ?? null,
        title: e.title,
        title_en: e.title_en,
        host: e.host || show?.host || "",
        host_image_url: e.host_image_url ?? show?.host_image_url ?? null,
        description: e.description,
        description_en: e.description_en,
        category: e.category,
        level: e.level,
        media_type: e.media_type === "video" ? "video" : "audio",
        cover_url: e.cover_url ?? show?.cover_url ?? null,
        cover_video_url: e.cover_video_url,
        duration_seconds: e.duration_seconds === null ? null : Number(e.duration_seconds),
        transcript: locked ? [] : cleanLines(e.transcript),
        chapters: cleanChapters(e.chapters),
        tags: e.tags ?? [],
        is_premium: e.is_premium || (!!show?.is_premium && !e.is_free),
        is_free: !!e.is_free,
        is_featured: e.is_featured,
        is_available: e.is_available,
        locked,
        product: productId ? (offers.get(productId) ?? null) : null,
        likes: stat.get(e.id)?.likes ?? 0,
        saves: stat.get(e.id)?.saves ?? 0,
      };
    });

  let liked: string[] = [];
  let saved: string[] = [];
  let followed: string[] = [];
  let userPlaylists: UserPodcastPlaylist[] = [];
  if (userId) {
    const [l, s, f, u] = await Promise.all([
      supabase.from("podcast_likes").select("episode_id").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("podcast_saves").select("episode_id").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("podcast_follows").select("show_id").eq("user_id", userId),
      supabase.from("podcast_user_playlists").select("id, title, episode_ids").eq("user_id", userId).order("created_at", { ascending: true }),
    ]);
    liked = (l.data ?? []).map((x) => x.episode_id as string);
    saved = (s.data ?? []).map((x) => x.episode_id as string);
    followed = f.error ? [] : (f.data ?? []).map((x) => x.show_id as string);
    userPlaylists = u.error ? [] : ((u.data ?? []) as UserPodcastPlaylist[]);
  }
  return { shows, episodes, playlists: (listsRes.data ?? []) as PodcastPlaylist[], userPlaylists, liked, saved, followed, isAdmin: !!adminUser };
});

/** Latest comments on an episode, with the author's display name. */
export async function getEpisodeComments(episodeId: string): Promise<PodcastComment[]> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return [];
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await admin.from("podcast_comments").select("id, body, created_at, user_id").eq("episode_id", episodeId).order("created_at", { ascending: false }).limit(100);
  if (error || !data) return [];
  const ids = [...new Set(data.map((c) => c.user_id as string))];
  const { data: profiles } = ids.length ? await admin.from("profiles").select("id, name").in("id", ids) : { data: [] };
  const names = new Map((profiles ?? []).map((p) => [p.id as string, (p.name as string | null) ?? ""]));
  return data.map((c) => ({ id: c.id as string, body: c.body as string, created_at: c.created_at as string, author: names.get(c.user_id as string) || "—", mine: c.user_id === auth.user?.id }));
}
