import "server-only";
import { DeleteObjectsCommand, GetObjectCommand, HeadBucketCommand, HeadObjectCommand, ListObjectsV2Command, PutBucketCorsCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * The media object storage (Liara, S3-compatible) that holds the private "courses" files: lesson and practice
 * videos, audio, PDFs. Configured with MEDIA_S3_ENDPOINT / _BUCKET / _ACCESS_KEY / _SECRET_KEY.
 * Nothing reads from it until the files have been copied over (see media/store.ts).
 */

const env = (k: string) => (process.env[k] ?? "").trim();

export function s3Settings() {
  let endpoint = env("MEDIA_S3_ENDPOINT").replace(/\/+$/, "");
  if (endpoint && !/^https?:\/\//.test(endpoint)) endpoint = `https://${endpoint}`;
  return { endpoint, bucket: env("MEDIA_S3_BUCKET").replace(/^\/+|\/+$/g, ""), accessKeyId: env("MEDIA_S3_ACCESS_KEY"), secretAccessKey: env("MEDIA_S3_SECRET_KEY"), region: env("MEDIA_S3_REGION") };
}

export const s3Configured = () => {
  const s = s3Settings();
  return Boolean(s.endpoint && s.bucket && s.accessKeyId && s.secretAccessKey);
};

/** The endpoint's host, for the Content-Security-Policy. */
export function s3Host(): string | null {
  try {
    return s3Configured() ? new URL(s3Settings().endpoint).host : null;
  } catch {
    return null;
  }
}

// S3-compatible services differ on the region name they sign with; the first one the bucket accepts is kept.
const REGIONS = ["default", "us-east-1", "auto"];
let client: S3Client | null = null;

function make(region: string) {
  const s = s3Settings();
  return new S3Client({ endpoint: s.endpoint, region, forcePathStyle: true, credentials: { accessKeyId: s.accessKeyId, secretAccessKey: s.secretAccessKey } });
}

export type S3Check = { ok: true; region: string } | { ok: false; error: string };

/** Connects and finds a working region. The error says what went wrong, without any secret. */
export async function s3Check(): Promise<S3Check> {
  if (!s3Configured()) return { ok: false, error: "not configured" };
  const s = s3Settings();
  const regions = s.region ? [s.region] : REGIONS;
  let last = "unknown";
  for (const region of regions) {
    const c = make(region);
    try {
      await c.send(new HeadBucketCommand({ Bucket: s.bucket }));
      client = c;
      return { ok: true, region };
    } catch (e) {
      const err = e as { name?: string; message?: string; $metadata?: { httpStatusCode?: number } };
      last = `${err.name ?? "Error"}${err.$metadata?.httpStatusCode ? ` (HTTP ${err.$metadata.httpStatusCode})` : ""}: ${err.message ?? ""}`.slice(0, 300);
      if (err.$metadata?.httpStatusCode === 404) return { ok: false, error: `bucket not found — ${last}` };
    }
  }
  return { ok: false, error: last };
}

async function s3(): Promise<S3Client> {
  if (client) return client;
  const r = await s3Check();
  if (!r.ok) throw new Error(`media storage: ${r.error}`);
  return client!;
}

const bucket = () => s3Settings().bucket;

export async function s3SignGet(path: string, seconds: number): Promise<string> {
  return getSignedUrl(await s3(), new GetObjectCommand({ Bucket: bucket(), Key: path }), { expiresIn: Math.min(seconds, 7 * 24 * 3600) });
}

export async function s3SignPut(path: string, seconds = 2 * 3600, contentType?: string): Promise<string> {
  return getSignedUrl(await s3(), new PutObjectCommand({ Bucket: bucket(), Key: path, ...(contentType ? { ContentType: contentType } : {}) }), { expiresIn: seconds });
}

export async function s3Remove(paths: string[]): Promise<void> {
  const keys = paths.filter(Boolean);
  for (let i = 0; i < keys.length; i += 1000) {
    await (await s3()).send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true } }));
  }
}

export async function s3Head(path: string): Promise<{ size: number } | null> {
  try {
    const r = await (await s3()).send(new HeadObjectCommand({ Bucket: bucket(), Key: path }));
    return { size: Number(r.ContentLength ?? 0) };
  } catch {
    return null;
  }
}

export async function s3Put(path: string, body: Uint8Array | string, contentType?: string): Promise<void> {
  await (await s3()).send(new PutObjectCommand({ Bucket: bucket(), Key: path, Body: body, ContentType: contentType }));
}

/** Every object (key and size), for the storage page and the copy check. */
export async function s3List(prefix = ""): Promise<{ key: string; size: number }[]> {
  const out: { key: string; size: number }[] = [];
  let token: string | undefined;
  do {
    const r = await (await s3()).send(new ListObjectsV2Command({ Bucket: bucket(), Prefix: prefix || undefined, ContinuationToken: token }));
    for (const o of r.Contents ?? []) if (o.Key) out.push({ key: o.Key, size: Number(o.Size ?? 0) });
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);
  return out;
}

/** Lets the app's pages upload to (admin) and read from (PDF viewer) signed URLs. */
export async function s3AllowBrowser(origins: string[]): Promise<{ ok: boolean; error?: string }> {
  try {
    await (await s3()).send(
      new PutBucketCorsCommand({
        Bucket: bucket(),
        CORSConfiguration: { CORSRules: [{ AllowedOrigins: origins, AllowedMethods: ["GET", "PUT", "HEAD"], AllowedHeaders: ["*"], ExposeHeaders: ["ETag", "Content-Length", "Content-Range", "Accept-Ranges"], MaxAgeSeconds: 3600 }] },
      }),
    );
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : "error" };
  }
}

export { s3 as s3Client, bucket as s3Bucket };
