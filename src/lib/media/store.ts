import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { s3Configured, s3Head, s3Put, s3Remove, s3SignGet, s3SignPut } from "./s3";

/**
 * The private "courses" files (videos, audio, PDFs) live in Supabase Storage until they've been copied to the
 * media object storage (Liara). Once the copy is complete a marker object is written there, and from then on every
 * signed URL, upload and delete goes to the object storage. Paths stay exactly the same, so no table changes.
 *
 * `courseFiles(client)` is a drop-in for `client.storage.from("courses")` with the calls the app uses.
 */

export const MIGRATED_MARKER = ".kf/migrated.json";
let cache: { on: boolean; at: number } | null = null;

/** True once the files have been copied over (cached for a minute). */
export async function mediaOnS3(): Promise<boolean> {
  if (!s3Configured()) return false;
  if (cache && Date.now() - cache.at < 60_000) return cache.on;
  const on = !!(await s3Head(MIGRATED_MARKER).catch(() => null));
  cache = { on, at: Date.now() };
  return on;
}

/** Switch back to Supabase for every read, upload and delete (the marker is removed). */
export async function unmarkMigrated() {
  await s3Remove([MIGRATED_MARKER]);
  cache = { on: false, at: Date.now() };
}

export async function markMigrated(details: Record<string, unknown>) {
  await s3Put(MIGRATED_MARKER, JSON.stringify({ at: new Date().toISOString(), ...details }), "application/json");
  cache = { on: true, at: Date.now() };
}

type Err = { message: string } | null;
const fail = (e: unknown): Err => ({ message: e instanceof Error ? e.message : "media storage error" });

/** Uploads to the object storage come back as a ticket whose `token` is the signed PUT URL itself (see MediaUpload). */
export function courseFiles(client: SupabaseClient) {
  const sb = () => client.storage.from("courses");
  return {
    async createSignedUrl(path: string, expiresIn: number, opts?: { download?: string | boolean }): Promise<{ data: { signedUrl: string } | null; error: Err }> {
      if (!(await mediaOnS3())) return sb().createSignedUrl(path, expiresIn, opts);
      try {
        return { data: { signedUrl: await s3SignGet(path, expiresIn) }, error: null };
      } catch (e) {
        return { data: null, error: fail(e) };
      }
    },
    async createSignedUrls(paths: string[], expiresIn: number): Promise<{ data: { path: string | null; signedUrl: string | null; error: string | null }[] | null; error: Err }> {
      if (!(await mediaOnS3())) return sb().createSignedUrls(paths, expiresIn);
      try {
        return { data: await Promise.all(paths.map(async (path) => ({ path, signedUrl: await s3SignGet(path, expiresIn), error: null }))), error: null };
      } catch (e) {
        return { data: null, error: fail(e) };
      }
    },
    async createSignedUploadUrl(path: string, contentType?: string): Promise<{ data: { path: string; token: string; signedUrl: string } | null; error: Err }> {
      if (!(await mediaOnS3())) return sb().createSignedUploadUrl(path);
      try {
        const url = await s3SignPut(path, 2 * 3600, contentType);
        return { data: { path, token: url, signedUrl: url }, error: null };
      } catch (e) {
        return { data: null, error: fail(e) };
      }
    },
    async remove(paths: string[]): Promise<{ data: unknown; error: Err }> {
      if (!(await mediaOnS3())) return sb().remove(paths);
      try {
        await s3Remove(paths);
        return { data: paths, error: null };
      } catch (e) {
        return { data: null, error: fail(e) };
      }
    },
  };
}
