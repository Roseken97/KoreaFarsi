"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { hasOnboarded } from "@/lib/onboarding";
import "./intro.css";

const INITIAL_STALL_MS = 850;
const BUFFER_STALL_MS = 1000;
const FALLBACK_HOLD_MS = 1250;
const FINISH_HOLD_MS = 250;
const CRISP_END_SECONDS = 1.15;
const MAX_MS = 8500;

export default function SplashPage() {
  const router = useRouter();
  const { m } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const target = hasOnboarded() ? "/home" : "/onboarding";
    router.prefetch(target);
    const el = video.current;
    let disposed = false;
    let finished = false;
    let navigated = false;
    let stall: ReturnType<typeof setTimeout>;
    let hold: ReturnType<typeof setTimeout>;
    const leave = () => {
      if (disposed || navigated) return;
      navigated = true;
      router.replace(target);
    };
    const finish = (holdMs: number) => {
      if (disposed || finished) return;
      finished = true;
      clearTimeout(stall);
      el?.pause();
      setStill(true);
      hold = setTimeout(leave, holdMs);
    };
    const fallback = () => finish(FALLBACK_HOLD_MS);
    const onEnded = () => finish(FINISH_HOLD_MS);
    // Keep the original soundtrack/animation playback; the last second settles on the
    // brand artwork itself, avoiding compression ringing on the logo's final hold.
    const onTimeUpdate = () => {
      if (el && Number.isFinite(el.duration) && el.duration - el.currentTime <= CRISP_END_SECONDS) {
        setStill(true);
      }
    };
    const onPlaying = () => clearTimeout(stall);
    const onWaiting = () => {
      if (finished) return;
      clearTimeout(stall);
      stall = setTimeout(fallback, BUFFER_STALL_MS);
    };
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const skipFilm = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      connection?.saveData === true || ["slow-2g", "2g"].includes(connection?.effectiveType ?? "");
    const play = async () => {
      if (!el || finished || disposed) return;
      try {
        await el.play();
      } catch {
        if (finished || disposed) return;
        el.muted = true;
        setMuted(true);
        try { await el.play(); } catch { fallback(); }
      }
    };
    let triedMp4 = false;
    const onError = () => {
      if (finished || disposed || !el) return;
      if (!triedMp4) {
        triedMp4 = true;
        el.src = "/splash/logo-intro.mp4";
        void play();
      } else {
        fallback();
      }
    };
    const hardLimit = setTimeout(leave, MAX_MS);
    if (!el || skipFilm) {
      fallback();
    } else {
      el.addEventListener("playing", onPlaying);
      el.addEventListener("waiting", onWaiting);
      el.addEventListener("ended", onEnded);
      el.addEventListener("timeupdate", onTimeUpdate);
      el.addEventListener("error", onError);
      stall = setTimeout(fallback, INITIAL_STALL_MS);
      triedMp4 = !el.canPlayType('video/webm; codecs="vp9, opus"');
      el.src = triedMp4 ? "/splash/logo-intro.mp4" : "/splash/logo-intro.webm";
      void play();
    }
    return () => {
      disposed = true;
      clearTimeout(stall);
      clearTimeout(hold);
      clearTimeout(hardLimit);
      el?.removeEventListener("playing", onPlaying);
      el?.removeEventListener("waiting", onWaiting);
      el?.removeEventListener("ended", onEnded);
      el?.removeEventListener("timeupdate", onTimeUpdate);
      el?.removeEventListener("error", onError);
      el?.pause();
      el?.removeAttribute("src");
      el?.load();
    };
  }, [router]);

  function unmute() {
    if (!video.current) return;
    video.current.muted = false;
    setMuted(false);
  }

  return (
    <div className="kf-launch" data-still={still}>
      <h1 className="sr-only">KoreaFarsi</h1>
      <p className="sr-only" role="status">{m.splash.loading}</p>
      <video ref={video} playsInline preload="none" aria-hidden="true" className="kf-launch-film" />
      <div className="kf-launch-finish" aria-hidden="true">
        {/* Original transparent brand artwork, not a compressed frame from the film. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- local, fixed aspect ratio, eager splash artwork */}
        <img src="/brand/logo-512.png" alt="" width={512} height={512} fetchPriority="high" decoding="async" className="kf-launch-logo" />
      </div>
      {muted && !still && (
        <button type="button" onClick={unmute} aria-label={m.splash.sound}
          className="absolute end-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] grid size-11 place-items-center rounded-full bg-white/70 text-ink shadow-soft backdrop-blur">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            <path d="m16 9.5 5 5M21 9.5l-5 5" />
          </svg>
        </button>
      )}
    </div>
  );
}
