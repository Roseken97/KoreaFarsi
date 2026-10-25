import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { RELEASE_COLUMNS, type AppRelease } from "./types";

/** Published releases, newest first (the What's new page; the newest one drives the update prompt). Empty if the table isn't there yet. */
export async function getPublishedReleases(limit = 30): Promise<AppRelease[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_releases").select(RELEASE_COLUMNS).eq("is_published", true).order("published_at", { ascending: false }).limit(limit);
  if (error) {
    console.error("[updates] published:", error.message);
    return [];
  }
  return (data ?? []) as AppRelease[];
}
