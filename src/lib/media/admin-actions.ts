"use server";

import { Upload } from "@aws-sdk/lib-storage";
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { listBucketFiles } from "@/lib/storage/stats";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { s3AllowBrowser, s3Bucket, s3Check, s3Client, s3Configured, s3List } from "./s3";
import { MIGRATED_MARKER, markMigrated, mediaOnS3 } from "./store";

/**
 * Admin → Storage → media storage: connection check, browser access (CORS), copying the private "courses" files
 * from Supabase to the media object storage, and switching the app over once every file is there.
 * The Supabase copies are left in place; nothing is deleted here.
 */

export type MediaStatus = {
  configured: boolean;
  connection: { ok: true; region: string } | { ok: false; error: string } | null;
  active: boolean;
  source: { count: number; bytes: number };
  copied: { count: number; bytes: number };
  missing: number;
  objectStorage: { count: number; bytes: number };
};

const ORIGINS = ["https://app.koreafarsi.ir", "https://koreafarsi.ir", "https://www.koreafarsi.ir"];

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}

async function compare() {
  const store = supabaseAdmin()!;
  const [source, target] = await Promise.all([listBucketFiles(store, "courses"), s3List()]);
  const there = new Map(target.map((o) => [o.key, o.size]));
  const missing = source.filter((f) => there.get(f.path) !== f.size);
  const copied = source.filter((f) => there.get(f.path) === f.size);
  const objects = target.filter((o) => !o.key.startsWith(".kf/"));
  return { source, missing, copied, objects };
}

export async function getMediaStatus(): Promise<MediaStatus | null> {
  if (!(await guard())) return null;
  const empty = { count: 0, bytes: 0 };
  if (!s3Configured()) return { configured: false, connection: null, active: false, source: empty, copied: empty, missing: 0, objectStorage: empty };
  const connection = await s3Check();
  if (!connection.ok) return { configured: true, connection, active: false, source: empty, copied: empty, missing: 0, objectStorage: empty };
  const { source, missing, copied, objects } = await compare();
  const sum = (xs: { size: number }[]) => xs.reduce((a, x) => a + x.size, 0);
  return {
    configured: true,
    connection,
    active: await mediaOnS3(),
    source: { count: source.length, bytes: sum(source) },
    copied: { count: copied.length, bytes: sum(copied) },
    missing: missing.length,
    objectStorage: { count: objects.length, bytes: sum(objects) },
  };
}

/** Lets admin pages upload straight to the bucket and the PDF reader fetch from it. */
export async function allowMediaBrowserAccess(): Promise<{ ok: boolean; error?: string }> {
  if (!(await guard())) return { ok: false, error: "forbidden" };
  return s3AllowBrowser(ORIGINS);
}

/**
 * Copies files that aren't in the object storage yet (or differ in size), streaming each one, until about 4 minutes
 * have passed. Call again until `remaining` is 0.
 */
export async function copyMediaBatch(): Promise<{ ok: true; copied: number; remaining: number; failed: string[] } | { ok: false; error: string }> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const check = await s3Check();
  if (!check.ok) return { ok: false, error: check.error };
  const started = Date.now();
  const { missing } = await compare();
  const client = await s3Client();
  let copied = 0;
  const failed: string[] = [];
  for (const file of missing) {
    if (Date.now() - started > 230_000) break;
    try {
      const { data, error } = await store.storage.from("courses").createSignedUrl(file.path, 3600);
      if (error || !data) throw new Error(error?.message ?? "no signed url");
      const res = await fetch(data.signedUrl);
      if (!res.ok || !res.body) throw new Error(`download HTTP ${res.status}`);
      await new Upload({
        client,
        params: { Bucket: s3Bucket(), Key: file.path, Body: res.body as unknown as ReadableStream, ContentType: res.headers.get("content-type") ?? undefined },
        queueSize: 2,
        partSize: 16 * 1024 * 1024,
      }).done();
      copied += 1;
    } catch (e) {
      failed.push(`${file.path}: ${e instanceof Error ? e.message.slice(0, 120) : "error"}`);
    }
  }
  const remaining = (await compare()).missing.length;
  return { ok: true, copied, remaining, failed: failed.slice(0, 10) };
}

/** Switches signed URLs, uploads and deletes to the object storage — only when every file is there with the same size. */
export async function activateMediaStorage(): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await guard())) return { ok: false, error: "forbidden" };
  const check = await s3Check();
  if (!check.ok) return { ok: false, error: check.error };
  const { source, missing } = await compare();
  if (missing.length) return { ok: false, error: `${missing.length} files are not copied yet` };
  await markMigrated({ files: source.length, marker: MIGRATED_MARKER });
  revalidatePath("/admin/storage");
  return { ok: true };
}
