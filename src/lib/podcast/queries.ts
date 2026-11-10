import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isCreator } from "@/lib/preview";
import type { LyricLine } from "@/lib/music/types";
import type { PodcastEpisode, PodcastEpisodeRow, PodcastPlaylist } from "./types";

function cleanLines(v: unknown): LyricLine[] {
  if (!Array.isArray(v)) return [];
  return v.filter((l): l is Record<string, unknown> => !!l && typeof l === "object").map((l) => ({ t: typeof l.t === "number" ? l.t : null, ko: String(l.ko ?? ""), fa: String(l.fa ?? "") }));
}

/** Product ids the signed-in learner owns. */
async function ownedProducts(): Promise<{ userId: string | null; owned: Set<string> }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { userId: null, owned: new Set() };
  const { data } = await supabase.from("user_library").select("product_id").eq("user_id", auth.user.id);
  return { userId: auth.user.id, owned: new Set((data ?? []).map((r) => r.product_id as string)) };
}

/**
 * Episodes for the podcast pages, read with the service role (the transcript column isn't readable by learners)
 * and trimmed per learner: no audio path ever, and the transcript only for free episodes, bought ones, and admins.
 * Empty until migration 0045 has run.
 */
export const getPodcastData = cache(async function getPodcastData(): Promise<{ episodes: PodcastEpisode[]; playlists: PodcastPlaylist[]; liked: string[]; saved: string[] }> {
  const empty = { episodes: [], playlists: [], liked: [], saved: [] };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const [preview, { userId, owned }] = await Promise.all([isCreator(), ownedProducts()]);

  let q = admin.from("podcast_episodes").select("*");
  q = preview ? q.or("is_available.eq.true,is_preview.eq.true") : q.eq("is_available", true);
  const [eps, stats, lists] = await Promise.all([
    q.order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    admin.from("podcast_stats").select("episode_id, likes, saves"),
    admin.from("podcast_playlists").select("*").eq("is_available", true).order("sort_order", { ascending: true }),
  ]);
  if (eps.error) {
    console.error("[podcast] episodes:", eps.error.message);
    return empty;
  }
  const rows = (eps.data ?? []) as PodcastEpisodeRow[];
  const productIds = [...new Set(rows.map((r) => r.product_id).filter((x): x is string => !!x))];
  const { data: products } = productIds.length
    ? await admin.from("products").select("id, slug, price, compare_at_prices, is_available, is_coming_soon").in("id", productIds)
    : { data: [] as { id: string; slug: string; price: number; compare_at_prices: Record<string, number> | null; is_available: boolean; is_coming_soon: boolean }[] };
  const productById = new Map((products ?? []).map((p) => [p.id as string, p]));
  const statById = new Map((stats.data ?? []).map((s) => [s.episode_id as string, s as { likes: number; saves: number }]));

  const episodes: PodcastEpisode[] = rows.map((r) => {
    const product = r.product_id ? productById.get(r.product_id) : undefined;
    const locked = r.is_premium && !preview && !(r.product_id && owned.has(r.product_id));
    const compare = product?.compare_at_prices ? Number(Object.values(product.compare_at_prices as Record<string, number>)[0]) || 0 : 0;
    return {
      id: r.id,
      title: r.title,
      title_en: r.title_en,
      host: r.host,
      host_image_url: r.host_image_url,
      description: r.description,
      description_en: r.description_en,
      category: r.category,
      level: r.level,
      cover_url: r.cover_url,
      cover_video_url: r.cover_video_url,
      duration_seconds: r.duration_seconds === null ? null : Number(r.duration_seconds),
      transcript: locked ? [] : cleanLines(r.transcript),
      is_premium: r.is_premium,
      is_featured: r.is_featured,
      is_available: r.is_available,
      locked,
      product: product ? { slug: product.slug, price: Number(product.price), compare_at: compare && compare > Number(product.price) ? compare : null, available: product.is_available && !product.is_coming_soon } : null,
      likes: statById.get(r.id)?.likes ?? 0,
      saves: statById.get(r.id)?.saves ?? 0,
    };
  });

  let liked: string[] = [];
  let saved: string[] = [];
  if (userId) {
    const supabase = await createClient();
    const [l, s] = await Promise.all([
      supabase.from("podcast_likes").select("episode_id").eq("user_id", userId),
      supabase.from("podcast_saves").select("episode_id").eq("user_id", userId).order("created_at", { ascending: false }),
    ]);
    liked = (l.data ?? []).map((x) => x.episode_id as string);
    saved = (s.data ?? []).map((x) => x.episode_id as string);
  }
  return { episodes, playlists: (lists.data ?? []) as PodcastPlaylist[], liked, saved };
});
