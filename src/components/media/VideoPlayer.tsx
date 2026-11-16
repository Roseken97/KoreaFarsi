"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { PlayGlyph, PauseGlyph } from "@/components/music/icons";
import { activeLine, formatTime } from "@/lib/music/lyrics";
import type { LyricLine } from "@/lib/music/types";
import { mediaFallback } from "@/components/media/mediaFallback";

const RATES = [1, 1.25, 1.5, 0.75];

const CcIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="3.5" />
    <path d="M10.5 10.2a2.4 2.4 0 1 0 0 3.6M17 10.2a2.4 2.4 0 1 0 0 3.6" />
  </svg>
);
const ExpandIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

/**
 * Private-file video player shared by podcast and food videos: the signed URL is fetched on mount, Persian/Korean
 * subtitles come from the timed transcript (CC toggle), with speed, a pink progress bar and full screen.
 */
export function VideoPlayer({
  loadSrc,
  enabled,
  poster,
  transcript,
  durationHint,
  labels,
  onTime,
  onPlay,
  seekRef,
  controlRef,
  autoPlay = false,
}: {
  loadSrc: () => Promise<string | null>;
  /** False when the viewer may not play it (signed out / locked): no URL is requested. */
  enabled: boolean;
  poster: string | null;
  transcript: LyricLine[];
  durationHint: number | null;
  labels: { play: string; cc: string; speed: string; fullscreen: string; unavailable: string | null };
  onTime?: (t: number) => void;
  onPlay?: () => void;
  seekRef?: MutableRefObject<((t: number) => void) | null>;
  /** Play, pause and seek from outside (e.g. a practice step that plays one sentence). */
  controlRef?: MutableRefObject<{ seek: (t: number) => void; play: () => void; pause: () => void } | null>;
  autoPlay?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(durationHint ?? 0);
  const [cc, setCc] = useState(true);
  const [rate, setRate] = useState(1);
  const load = useRef(loadSrc);
  useEffect(() => {
    load.current = loadSrc;
  });

  useEffect(() => {
    let live = true;
    if (enabled)
      void load.current().then((u) => {
        if (!live) return;
        if (u) setSrc(u);
        else setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [enabled]);

  useEffect(() => {
    if (!controlRef) return;
    controlRef.current = {
      seek: (s: number) => {
        if (video.current) video.current.currentTime = s;
      },
      play: () => void video.current?.play(),
      pause: () => video.current?.pause(),
    };
  }, [controlRef]);
  useEffect(() => {
    if (!seekRef) return;
    seekRef.current = (s: number) => {
      if (video.current) video.current.currentTime = s;
    };
  }, [seekRef]);

  const line = activeLine(transcript, time);
  const sub = line >= 0 ? transcript[line] : null;
  const frac = dur > 0 ? Math.min(1, time / dur) : 0;
  const toggle = () => (video.current?.paused ? void video.current.play() : video.current?.pause());

  return (
    <div ref={box} onContextMenu={(e) => e.preventDefault()} className="relative aspect-video overflow-hidden rounded-[26px] bg-[#120c25] shadow-[0_20px_40px_-20px_color-mix(in_srgb,var(--mu-deep)_80%,transparent)]">
      <video
        ref={video}
        src={src ?? undefined}
        poster={poster ?? undefined}
        onError={mediaFallback}
        playsInline
        autoPlay={autoPlay}
        preload="metadata"
        // Videos are watched in the app, never saved: no download item, no long-press/right-click menu.
        controlsList="nodownload"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        className="size-full object-cover"
        onPlay={() => {
          setPlaying(true);
          onPlay?.();
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          setTime(e.currentTarget.currentTime);
          onTime?.(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) setDur(e.currentTarget.duration);
          e.currentTarget.playbackRate = rate;
        }}
        onClick={toggle}
      />
      {!playing && (
        <button type="button" onClick={toggle} disabled={!src} aria-label={labels.play} className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-white/20 text-white ring-2 ring-white/80 backdrop-blur-md disabled:opacity-60">
          <PlayGlyph size={26} className="translate-x-[2px]" />
        </button>
      )}
      {(failed || !enabled) && labels.unavailable && <p className="absolute inset-x-6 top-1/2 mt-12 text-center text-[12px] text-white/85">{labels.unavailable}</p>}
      <div className="absolute end-3 top-3 flex gap-2">
        {transcript.length > 0 && (
          <button type="button" onClick={() => setCc((v) => !v)} aria-pressed={cc} aria-label={labels.cc} className={`grid size-10 place-items-center rounded-full backdrop-blur-md ${cc ? "bg-(--mu-a) text-white" : "bg-black/35 text-white"}`}>
            <CcIcon />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
            setRate(next);
            if (video.current) video.current.playbackRate = next;
          }}
          aria-label={labels.speed}
          className="grid h-10 min-w-10 place-items-center rounded-full bg-black/35 px-2 text-[12px] font-bold text-white backdrop-blur-md"
          dir="ltr"
        >
          {rate}x
        </button>
      </div>
      {cc && sub && (playing || time > 0) && (
        <p className="absolute inset-x-6 bottom-14 mx-auto w-fit max-w-[90%] rounded-2xl bg-black/55 px-4 py-2 text-center text-[13px] leading-6 text-white backdrop-blur-sm">
          {sub.fa && (
            <span className="block" dir="rtl">
              {sub.fa}
            </span>
          )}
          <span className={`block ${sub.fa ? "text-[11.5px] text-white/75" : ""}`} lang="ko">
            {sub.ko}
          </span>
        </p>
      )}
      <div dir="ltr" className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.55))] px-4 pt-6 pb-3 text-[12px] font-medium text-white tabular-nums">
        <button type="button" onClick={toggle} disabled={!src} aria-label={labels.play} className="grid size-7 place-items-center">
          {playing ? <PauseGlyph size={16} /> : <PlayGlyph size={16} />}
        </button>
        <span>{formatTime(time)}</span>
        <div className="relative h-1.5 flex-1 rounded-full bg-white/30">
          <span className="absolute inset-y-0 left-0 rounded-full bg-(--mu-a)" style={{ width: `${frac * 100}%` }} />
          <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--mu-a) ring-2 ring-white" style={{ left: `${frac * 100}%` }} />
          <input type="range" min={0} max={dur || 0} step={0.5} value={Math.min(time, dur || 0)} onChange={(e) => video.current && (video.current.currentTime = Number(e.target.value))} aria-label="seek" className="absolute inset-0 -my-2 h-5 w-full cursor-pointer opacity-0" />
        </div>
        <span>{formatTime(dur)}</span>
        <button type="button" aria-label={labels.fullscreen} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())} className="grid size-8 place-items-center">
          <ExpandIcon />
        </button>
      </div>
    </div>
  );
}
