"use client";
import { useEffect, useRef, useState } from "react";

/** Overlay inside the existing .approved-visual; preserve the real poster/art behind it. */
export function StoreCoverVideo({ src, kind, locale }: {
  src?: string | null;
  kind: "four-skills" | "specialized" | "books" | "assistant";
  locale: "fa" | "en";
}) {
  if (!src || kind === "assistant") return null;
  return <Loop key={src} src={src} locale={locale} />;
}
function Loop({ src, locale }: { src: string; locale: "fa" | "en" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const resume = useRef<() => void>(() => {});
  const stopped = useRef(false);
  const manual = useRef(false);
  useEffect(() => {
    const video = ref.current;
    if (!video || failed) return;
    let visible = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (visible && !document.hidden && !stopped.current && (!reduced.matches || manual.current)) {
        void video.play().catch(() => setPlaying(false));
      } else video.pause();
    };
    resume.current = sync;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .2 });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      video.pause();
      resume.current = () => {};
    };
  }, [src, failed]);
  if (failed) return null;
  const label = locale === "fa" ? (playing ? "توقف ویدئوی کاور" : "پخش ویدئوی کاور") : (playing ? "Pause cover video" : "Play cover video");
  return <>
    <video ref={ref} className={`kf-card-video ${ready ? "is-ready" : ""}`} src={src} muted loop playsInline preload="metadata"
      aria-hidden="true" onLoadedData={() => setReady(true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => setFailed(true)} />
    {ready && <button type="button" className="kf-video-toggle" aria-label={label} title={label}
      onClick={(event) => {
        event.preventDefault(); event.stopPropagation();
        const video = ref.current; if (!video) return;
        if (video.paused) { manual.current = true; stopped.current = false; resume.current(); }
        else { stopped.current = true; video.pause(); }
      }}>
      <svg viewBox="0 0 16 16" aria-hidden="true">{playing ? <>
        <rect x="4" y="3" width="2.7" height="10" rx="1" fill="currentColor" />
        <rect x="9.3" y="3" width="2.7" height="10" rx="1" fill="currentColor" />
      </> : <path d="M5 3.2v9.6L13 8Z" fill="currentColor" />}</svg>
    </button>}
  </>;
}
