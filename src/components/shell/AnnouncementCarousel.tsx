"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/** How long a slide without video stays before the next one. */
const SLIDE_MS = 3000;
const HOME_SLIDE_MS = 5500;
/** A video that won't start (blocked autoplay, broken file) gives way after this long. */
const STUCK_VIDEO_MS = 6000;
import { ChevronIcon } from "@/components/icons";
import type { Announcement } from "@/lib/announcements/types";
import type { Locale } from "@/lib/i18n/config";

/** Scroll position in slides (RTL tracks report a negative scrollLeft). */
const position = (el: HTMLDivElement) => Math.abs(el.scrollLeft) / el.clientWidth;

function scrollToSlide(el: HTMLDivElement, i: number, smooth: boolean) {
  const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
  el.scrollTo({ left: sign * i * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
}

/**
 * Multiple active announcements shown back-to-back: swipe/scroll-snap carousel with dot indicators that loops
 * endlessly. A copy of the first card sits after the last one; when the track settles on that copy it jumps back to
 * the real first card without animation, so the slides keep moving forward with no visible rewind.
 */
export function AnnouncementCarousel({ items, locale, height, homeLaunch = false }: { items: Announcement[]; locale: Locale; height: string; homeLaunch?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;
  const loop = count > 1;

  function slideTo(i: number, smooth = true) {
    if (trackRef.current) scrollToSlide(trackRef.current, i, smooth);
  }

  function onScroll() {
    const el = trackRef.current;
    if (!el) return;
    const pos = position(el);
    // Settled on the copy of the first card: jump to the real one.
    if (loop && Math.abs(pos - count) < 0.02) {
      slideTo(0, false);
      setIndex(0);
      return;
    }
    setIndex(Math.round(pos) % count);
  }

  /** Next slide (the copy of the first after the last, which then jumps back); waits while a finger is down or the tab is hidden. */
  function advance() {
    const el = trackRef.current;
    if (!el || paused || (homeLaunch && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    if (holdRef.current || document.hidden) {
      window.setTimeout(advance, 1000);
      return;
    }
    scrollToSlide(el, Math.round(position(el)) + 1, true);
  }

  // Image and text slides move on after SLIDE_MS; a video slide moves on when its video ends (Card calls onDone).
  const current = items[index];
  useEffect(() => {
    if (!loop || paused || current?.video_url) return;
    const id = window.setTimeout(advance, homeLaunch ? HOME_SLIDE_MS : SLIDE_MS);
    return () => window.clearTimeout(id);
    // advance only reads refs, so a new closure each render is fine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop, index, current?.video_url, homeLaunch, paused]);

  return (
    <div className={`relative overflow-hidden rounded-hero shadow-lift ${height}`}>
      <div
        ref={trackRef}
        onScroll={onScroll}
        onPointerDown={() => {
          holdRef.current = true;
        }}
        onPointerUp={() => {
          holdRef.current = false;
        }}
        onPointerCancel={() => {
          holdRef.current = false;
        }}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((a, i) => (
          <Card key={a.id} announcement={a} locale={locale} active={i === index} single={!loop} onDone={advance} />
        ))}
        {loop && (
          <div aria-hidden="true" className="h-full w-full shrink-0 snap-start" inert>
            <Card announcement={items[0]} locale={locale} active={false} single={false} onDone={() => {}} />
          </div>
        )}
      </div>

      {loop && homeLaunch && (
        <button
          type="button"
          className="absolute bottom-2 start-3 grid size-7 place-items-center rounded-full bg-surface/90 text-xs text-ink shadow-soft"
          aria-label={locale === "fa" ? (paused ? "پخش جابه‌جایی اعلان‌ها" : "توقف جابه‌جایی اعلان‌ها") : (paused ? "Resume announcements" : "Pause announcements")}
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          <span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>
        </button>
      )}

      {loop && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button key={i} onClick={() => slideTo(i)} aria-label={`${i + 1}`} className={`size-1.5 rounded-full transition ${i === index ? "w-4 bg-ink" : "bg-ink/25"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ announcement, locale, active, single, onDone }: { announcement: Announcement; locale: Locale; active: boolean; single: boolean; onDone: () => void }) {
  const title = locale === "en" ? announcement.title_en || announcement.title : announcement.title;
  const body = locale === "en" ? announcement.body_en || announcement.body : announcement.body;
  const video = announcement.video_url;
  const image = locale === "en" ? announcement.image_url_en ?? announcement.image_url : announcement.image_url;
  const hasImage = Boolean(image) || Boolean(video);
  const launchArt = announcement.id === "kf-home-launch";

  const inner = (
    <div className="relative h-full w-full shrink-0 snap-start overflow-hidden bg-gradient-to-br from-blush-soft via-cream to-sage-soft">
      {video ? (
        <BannerVideo src={video} poster={image} active={active} single={single} onDone={onDone} />
      ) : (
        image && <Image src={image} alt={launchArt ? [title, body].filter(Boolean).join(" · ") : ""} fill sizes={launchArt ? "(min-width: 440px) 408px, 100vw" : "100vw"} className={launchArt ? "object-cover object-right" : "object-cover"} />
      )}

      {hasImage ? (
        // Image speaks for itself — only a small tap-target chip in the corner, no text laid over the artwork.
        announcement.href && (
          <>
            <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/45 to-transparent" aria-hidden="true" />
            <span className="absolute end-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-soft backdrop-blur">
              {locale === "fa" ? "کلیک کنید" : "Tap to view"}
              <ChevronIcon width={12} height={12} className="rtl:-scale-x-100" />
            </span>
          </>
        )
      ) : (
        <div className="relative flex h-full flex-col justify-center p-6">
          <p className="max-w-[16rem] font-display text-xl leading-snug font-semibold text-ink" dir="auto">
            {title}
          </p>
          {body && (
            <p className="mt-1.5 max-w-[18rem] text-sm leading-6 text-ink-soft" dir="auto">
              {body}
            </p>
          )}
          {announcement.href && (
            <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-surface/90 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-soft backdrop-blur">
              {locale === "fa" ? "بیشتر بدانید" : "Learn more"}
              <ChevronIcon width={13} height={13} className="rtl:-scale-x-100" />
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="h-full w-full shrink-0 snap-start">{announcement.href ? <Link href={announcement.href} className="block h-full">{inner}</Link> : inner}</div>
  );
}

/**
 * A banner video. On its own it loops; in a carousel it plays from the start each time its slide becomes active, plays
 * through once and then hands over to the next slide (onDone). Muted + playsInline is what lets phones autoplay it;
 * the image, if any, is the poster until the first frame. If it can't start, the carousel moves on after STUCK_VIDEO_MS.
 */
function BannerVideo({ src, poster, active, single, onDone }: { src: string; poster: string | null; active: boolean; single: boolean; onDone: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!active) {
      video.pause();
      return;
    }
    let started = false;
    const onPlaying = () => {
      started = true;
    };
    video.addEventListener("playing", onPlaying);
    video.currentTime = 0;
    video.play().catch(() => {});
    // Autoplay blocked or the file won't load: don't hold the carousel forever.
    const stuck = single ? 0 : window.setTimeout(() => !started && doneRef.current(), STUCK_VIDEO_MS);
    return () => {
      video.removeEventListener("playing", onPlaying);
      window.clearTimeout(stuck);
    };
  }, [active, single]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster ?? undefined}
      muted
      loop={single}
      playsInline
      preload={active ? "auto" : "metadata"}
      onEnded={() => active && !single && doneRef.current()}
      onError={() => active && !single && doneRef.current()}
      aria-hidden="true"
      className="absolute inset-0 size-full object-cover"
    />
  );
}
