"use server";

import { Upload } from "@aws-sdk/lib-storage";
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { listBucketFiles } from "@/lib/storage/stats";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { s3AllowBrowser, s3Bucket, s3Check, s3Client, s3Configured, s3Head, s3List, s3Remove, s3SignGet, s3SignPut } from "./s3";
import { MIGRATED_MARKER, markMigrated, mediaOnS3, unmarkMigrated } from "./store";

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

/** A signed PUT and GET for a tiny test file, so the admin's browser can show whether it may reach the bucket (CORS). */
export async function browserTestUrls(): Promise<{ ok: true; put: string; get: string } | { ok: false; error: string }> {
  if (!(await guard())) return { ok: false, error: "forbidden" };
  const check = await s3Check();
  if (!check.ok) return { ok: false, error: check.error };
  const key = ".kf/browser-test.txt";
  return { ok: true, put: await s3SignPut(key, 600), get: await s3SignGet(key, 600) };
}

/** Removes the test file once the browser test is done; true if it had been written. */
export async function finishBrowserTest(): Promise<boolean> {
  if (!(await guard())) return false;
  const there = !!(await s3Head(".kf/browser-test.txt"));
  await s3Remove([".kf/browser-test.txt"]).catch(() => {});
  return there;
}

/**
 * The bucket doesn't let the browser read its upload responses (no CORS headers), so an upload can arrive while the
 * browser reports a network error. The uploader then asks here whether the file is really there, at full size.
 */
export async function verifyMediaUpload(path: string, size: number): Promise<boolean> {
  if (!(await getAdminUser())) return false;
  if (!/^[\w\-./]+$/.test(path) || path.includes("..")) return false;
  const head = await s3Head(path).catch(() => null);
  return !!head && head.size === size;
}

type Probe = { status: number; type: string | null; ranges: string | null; error: string | null };
async function probe(url: string, headers: Record<string, string> = {}): Promise<Probe> {
  try {
    const res = await fetch(url, { headers: { range: "bytes=0-1023", ...headers } });
    return { status: res.status, type: res.headers.get("content-type"), ranges: res.headers.get("content-range") ?? res.headers.get("accept-ranges"), error: res.ok ? null : (await res.text()).slice(0, 300) };
  } catch (e) {
    return { status: 0, type: null, ranges: null, error: e instanceof Error ? e.message.slice(0, 200) : "fetch failed" };
  }
}

export type PlaybackSample = { kind: "video" | "audio"; path: string; liara: string; viaSite: string; supabase: string | null; server: Probe; serverAsBrowser: Probe };

/**
 * Playback check: one real video and one real audio file. For each, the server asks the storage plainly and as a
 * browser on our site would (Referer/Origin), and returns three links for the admin's browser to try: straight from
 * the storage, through our own site, and the original on Supabase.
 */
export async function diagnoseMediaPlayback(): Promise<{ ok: true; samples: PlaybackSample[] } | { ok: false; error: string }> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const check = await s3Check();
  if (!check.ok) return { ok: false, error: check.error };
  const objects = await s3List();
  const picks: { kind: "video" | "audio"; key: string }[] = [];
  const v = objects.find((o) => /\.(mp4|mov|m4v)$/i.test(o.key));
  const a = objects.find((o) => /\.(mp3|m4a|aac|wav|ogg)$/i.test(o.key));
  if (v) picks.push({ kind: "video", key: v.key });
  if (a) picks.push({ kind: "audio", key: a.key });
  if (!picks.length) return { ok: false, error: "no video or audio file on the storage" };
  const samples: PlaybackSample[] = [];
  for (const p of picks) {
    const liara = await s3SignGet(p.key, 3600);
    const sb = await store.storage.from("courses").createSignedUrl(p.key, 3600);
    samples.push({
      kind: p.kind,
      path: p.key,
      liara,
      viaSite: `/api/media/file?u=${encodeURIComponent(liara)}`,
      supabase: sb.data?.signedUrl ?? null,
      server: await probe(liara),
      serverAsBrowser: await probe(liara, { referer: "https://app.koreafarsi.ir/", origin: "https://app.koreafarsi.ir", "user-agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36" }),
    });
  }
  return { ok: true, samples };
}

/** Serve files from Supabase again (its copies were never deleted). Reports files that exist only on the object storage. */
export async function deactivateMediaStorage(): Promise<{ ok: true; onlyOnObjectStorage: string[] } | { ok: false; error: string }> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const check = await s3Check();
  if (!check.ok) return { ok: false, error: check.error };
  const [source, target] = await Promise.all([listBucketFiles(store, "courses"), s3List()]);
  const inSupabase = new Set(source.map((f) => f.path));
  const onlyOnObjectStorage = target.map((o) => o.key).filter((k) => !k.startsWith(".kf/") && !inSupabase.has(k));
  await unmarkMigrated();
  revalidatePath("/admin/storage");
  return { ok: true, onlyOnObjectStorage: onlyOnObjectStorage.slice(0, 20) };
}
