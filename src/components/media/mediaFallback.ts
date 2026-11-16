import type { SyntheticEvent } from "react";

/**
 * If a video or audio file on the media object storage won't load straight in the browser, play it through the
 * site's own pass-through instead (/api/media/file only accepts signed links to our bucket). Returns true when it
 * switched, so callers can skip their own error message. Same-origin and Supabase links are left alone.
 */
export function retryThroughSite(el: HTMLMediaElement): boolean {
  const src = el.currentSrc || el.src;
  if (!src || src.includes("/api/media/file")) return false;
  try {
    const u = new URL(src, window.location.href);
    if (u.origin === window.location.origin || u.hostname.endsWith(".supabase.co") || u.protocol === "blob:") return false;
    if (!u.searchParams.has("X-Amz-Signature")) return false;
    const autoplay = !el.paused;
    el.src = `/api/media/file?u=${encodeURIComponent(u.href)}`;
    el.load();
    if (autoplay) void el.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/** For JSX: <video onError={mediaFallback} />. */
export const mediaFallback = (e: SyntheticEvent<HTMLMediaElement>) => void retryThroughSite(e.currentTarget);
