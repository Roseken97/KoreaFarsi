"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { RELEASE_COLUMNS, type AppRelease } from "./types";

export type ReleaseInput = { id?: string; version: string; title: string; title_en: string; notes: string; notes_en: string; mandatory: boolean };
export type ReleaseResult = { ok: true } | { ok: false; error: "forbidden" | "invalid" | "missingTable" | "generic" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}

/** "relation does not exist": migration 0033 hasn't been run yet. */
const missingTable = (code?: string) => code === "42P01" || code === "PGRST205";

function done() {
  revalidatePath("/admin/updates");
  revalidatePath("/account/updates");
}

/** Every release, drafts included, newest first. `missingTable` tells the page to ask for the migration. */
export async function listReleasesAdmin(): Promise<{ releases: AppRelease[]; missingTable: boolean }> {
  const store = await guard();
  if (!store) return { releases: [], missingTable: false };
  const { data, error } = await store.from("app_releases").select(RELEASE_COLUMNS).order("created_at", { ascending: false }).limit(100);
  if (error) return { releases: [], missingTable: missingTable(error.code) };
  return { releases: (data ?? []) as AppRelease[], missingTable: false };
}

/** Creates a draft, or edits a release (a published one stays published with the new text). */
export async function saveRelease(input: ReleaseInput): Promise<ReleaseResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const row = {
    version: input.version.trim().slice(0, 40),
    title: input.title.trim().slice(0, 160),
    title_en: input.title_en.trim().slice(0, 160) || null,
    notes: input.notes.trim().slice(0, 4000),
    notes_en: input.notes_en.trim().slice(0, 4000) || null,
    mandatory: Boolean(input.mandatory),
  };
  if (!row.version || !row.title || (input.id && !UUID.test(input.id))) return { ok: false, error: "invalid" };
  const { error } = input.id ? await store.from("app_releases").update(row).eq("id", input.id) : await store.from("app_releases").insert(row);
  if (error) {
    console.error("[updates] save:", error.message);
    return { ok: false, error: missingTable(error.code) ? "missingTable" : "generic" };
  }
  done();
  return { ok: true };
}

/** Publishes a release (users see it as an update from now on) or takes it back to draft. */
export async function setReleasePublished(id: string, published: boolean): Promise<ReleaseResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!UUID.test(id)) return { ok: false, error: "invalid" };
  const { error } = await store
    .from("app_releases")
    .update(published ? { is_published: true, published_at: new Date().toISOString() } : { is_published: false })
    .eq("id", id);
  if (error) {
    console.error("[updates] publish:", error.message);
    return { ok: false, error: "generic" };
  }
  done();
  return { ok: true };
}

export async function deleteRelease(id: string): Promise<ReleaseResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!UUID.test(id)) return { ok: false, error: "invalid" };
  const { error } = await store.from("app_releases").delete().eq("id", id);
  if (error) {
    console.error("[updates] delete:", error.message);
    return { ok: false, error: "generic" };
  }
  done();
  return { ok: true };
}
