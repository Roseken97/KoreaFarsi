"use client";
import type { Locale } from "@/lib/i18n/config";
import { mediaFallback } from "@/components/media/mediaFallback";

/** Restore the original native video player and dark, rounded video surface.
 * Main lesson and video parts still receive the same authorized signed URL
 * and the same onEnded callback from their existing parents. */
export function ApprovedLessonVideo({src,locale,onFinished}:{src:string;locale:Locale;onFinished:()=>void}) {
  return (
    <video
      key={src}
      src={src}
      controls
      controlsList="nodownload noremoteplayback"
      disablePictureInPicture
      disableRemotePlayback
      playsInline
      preload="metadata"
      aria-label={locale==="fa"?"ویدئوی آموزشی":"Lesson video"}
      onContextMenu={e=>e.preventDefault()}
      onError={mediaFallback}
      onEnded={onFinished}
      className="aspect-video w-full rounded-card bg-ink shadow-soft"
    />
  );
}
