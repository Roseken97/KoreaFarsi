"use client";
import { useEffect, useRef, useState } from "react";

/** Decorative loop, only when visible and motion is allowed. Poster remains behind it. */
export function StoreCoverVideo({ src, kind }: {
  src?: string | null;
  kind: "four-skills" | "specialized" | "books" | "assistant";
}) {
  if (!src || kind === "assistant") return null;
  return <Loop key={src} src={src} />;
}
function Loop({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video || failed) return;
    let visible = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (visible && !document.hidden && !reduced.matches) void video.play().catch(() => {});
      else {video.pause(); if(reduced.matches) setReady(false);}
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .2 });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); reduced.removeEventListener("change", sync); video.pause(); };
  }, [src, failed]);
  if (failed) return null;
  return <video ref={ref} className={`kf-card-video ${ready ? "is-ready" : ""}`} src={src} muted loop playsInline preload="metadata"
    aria-hidden="true" tabIndex={-1} onPlaying={() => setReady(true)} onError={() => setFailed(true)} />;
}
