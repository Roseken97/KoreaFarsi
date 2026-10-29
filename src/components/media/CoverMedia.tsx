"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

/**
 * A cover that can be a photo, a video, or both. With a video it plays muted on a loop (muted + playsInline is what
 * lets phones autoplay it) and the photo is its poster until the first frame; `still` shows the video's poster or
 * first frame without playing it, for small thumbnails where many moving covers would be heavy. Visitors who ask for
 * reduced motion get the still too. Fills its (relative) parent like next/image `fill`; renders nothing without media.
 */
export function CoverMedia({
  image,
  video,
  alt = "",
  sizes,
  priority,
  still,
  className = "object-cover",
}: {
  image: string | null | undefined;
  video?: string | null;
  alt?: string;
  sizes: string;
  priority?: boolean;
  still?: boolean;
  className?: string;
}) {
  if (video && !(still && image)) return <LoopingVideo src={video} poster={image ?? null} play={!still} className={className} />;
  if (image) return <Image src={image} alt={alt} fill sizes={sizes} priority={priority} className={className} />;
  return null;
}

function LoopingVideo({ src, poster, play, className }: { src: string; poster: string | null; play: boolean; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  // Plays only while on screen, so a row of video cards doesn't decode them all at once.
  useEffect(() => {
    const video = ref.current;
    if (!video || !play || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? video.play().catch(() => {}) : video.pause()), { threshold: 0.25 });
    observer.observe(video);
    return () => observer.disconnect();
  }, [play, src]);

  return (
    <video
      ref={ref}
      // Without a poster, "#t=0.1" makes browsers paint the first frame instead of a blank box.
      src={poster ? src : `${src}#t=0.1`}
      poster={poster ?? undefined}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      className={`absolute inset-0 size-full ${className}`}
    />
  );
}
