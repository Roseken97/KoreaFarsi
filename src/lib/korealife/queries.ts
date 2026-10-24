import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { KoreaLifePost } from "./types";

/**
 * Memoized per request: a page and its generateMetadata both read the list.
 * `includeHidden` (admin preview only) also returns posts marked "Preview" (Available off); RLS hides
 * those from the normal client, so the service role reads them.
 */
export const getKoreaLifePosts = cache(async function getKoreaLifePosts(includeHidden: boolean = false): Promise<KoreaLifePost[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = (includeHidden ? supabaseAdmin() : null) ?? (await createClient());
  let query = supabase.from("korea_life_posts").select("*");
  query = includeHidden ? query.or("is_available.eq.true,is_preview.eq.true") : query.eq("is_available", true);
  const { data, error } = await query
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[korea-life] list:", error.message);
    return [];
  }
  return (data ?? []) as KoreaLifePost[];
});

export async function getKoreaLifePost(slug: string, includeHidden: boolean = false): Promise<KoreaLifePost | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = (includeHidden ? supabaseAdmin() : null) ?? (await createClient());
  let query = supabase.from("korea_life_posts").select("*").eq("slug", slug);
  query = includeHidden ? query.or("is_available.eq.true,is_preview.eq.true") : query.eq("is_available", true);
  const { data, error } = await query.maybeSingle();
  if (error) {
    console.error("[korea-life] get:", error.message);
    return null;
  }
  return (data as KoreaLifePost | null) ?? null;
}
