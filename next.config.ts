import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** The media object storage (Liara, S3-compatible) that serves lesson videos, audio and PDFs by signed URL. */
const mediaHost = (() => {
  const raw = (process.env.MEDIA_S3_ENDPOINT ?? "").trim();
  if (!raw) return "";
  try {
    return ` https://${new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`).host}`;
  } catch {
    return "";
  }
})();

/**
 * Content-Security-Policy: which origins the browser may load code and data from.
 * - accounts.google.com: "Sign in with Google" button (script, iframe, styles).
 * - *.supabase.co: auth, database, storage uploads/downloads and realtime.
 * - MEDIA_S3_ENDPOINT's host: the media object storage (signed video/audio/PDF URLs, admin uploads).
 * - vercel.live: Vercel's preview-deployment toolbar.
 * - www.openstreetmap.org: the map tab on travel videos (embedded map, no key).
 * Next.js inlines small bootstrap scripts and styles, hence 'unsafe-inline';
 * 'unsafe-eval' is only needed by the dev server's hot reload.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://accounts.google.com https://challenges.cloudflare.com https://vercel.live`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  `media-src 'self' blob: https://*.supabase.co${mediaHost}`,
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${mediaHost} https://accounts.google.com https://challenges.cloudflare.com https://vercel.live https://pay.koreafarsi.ir${isDev ? " ws:" : ""}`,
  "frame-src https://accounts.google.com https://challenges.cloudflare.com https://vercel.live https://www.openstreetmap.org",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com https://*.supabase.co",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  images: {
    // Product covers uploaded to Supabase Storage (public buckets).
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Other sites get no referrer: the media storage refuses (404) requests that carry our address, and it keeps
          // learners' pages private. Same-origin requests still get the full referrer.
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
          { key: "Content-Security-Policy", value: csp },
          // HTTPS only, for two years, on koreafarsi.ir and its subdomains.
          ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      {
        // The service worker must never be served stale, or updates won't reach users.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;
