import { s3Host, s3Settings } from "@/lib/media/s3";

/**
 * Same-origin pass-through for files on the media object storage, for readers that fetch with JavaScript (the PDF
 * viewer) while the bucket doesn't send CORS headers. Only already-signed URLs to our own bucket are accepted — the
 * signature is the permission, so this grants nothing the URL didn't already allow. Range requests pass through.
 */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("u") ?? "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const host = s3Host();
  const bucket = s3Settings().bucket;
  if (!host || target.protocol !== "https:" || target.host !== host || !target.pathname.startsWith(`/${bucket}/`) || !target.searchParams.has("X-Amz-Signature")) {
    return new Response("Forbidden", { status: 403 });
  }
  const range = req.headers.get("range");
  const upstream = await fetch(target, { headers: range ? { range } : {} });
  // Served from our own origin, so it must never run as a page: no scripts, and markup types are sent as plain bytes.
  const headers = new Headers({ "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-security-policy": "sandbox; default-src 'none'" });
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (/html|xml|svg|javascript/i.test(headers.get("content-type") ?? "")) headers.set("content-type", "application/octet-stream");
  return new Response(upstream.body, { status: upstream.status, headers });
}
