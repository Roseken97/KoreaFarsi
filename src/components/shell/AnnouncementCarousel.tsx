"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
export function AnnouncementCarousel({ items, locale, height }: { items: Announcement[]; locale: Locale; height: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef(false);
  const [index, setIndex] = useState(0);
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

  // Auto-advance forever so users notice there's more than one announcement; paused while a finger or pointer is down.
  useEffect(() => {
    if (!loop) return;
    const id = setInterval(() => {
      const el = trackRef.current;
      if (!el || holdRef.current || document.hidden) return;
      scrollToSlide(el, Math.round(position(el)) + 1, true);
    }, 3000);
    return () => clearInterval(id);
  }, [loop]);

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
        {items.map((a) => (
          <Card key={a.id} announcement={a} locale={locale} />
        ))}
        {loop && (
          <div aria-hidden="true" className="h-full w-full shrink-0 snap-start" inert>
            <Card announcement={items[0]} locale={locale} />
          </div>
        )}
      </div>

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

function Card({ announcement, locale }: { announcement: Announcement; locale: Locale }) {
  const title = locale === "en" ? announcement.title_en || announcement.title : announcement.title;
  const body = locale === "en" ? announcement.body_en || announcement.body : announcement.body;
  const video = announcement.video_url;
  const hasImage = Boolean(announcement.image_url) || Boolean(video);

  const inner = (
    <div className="relative h-full w-full shrink-0 snap-start overflow-hidden bg-gradient-to-br from-blush-soft via-cream to-sage-soft">
      {video ? (
        // Muted + playsInline is what lets phones autoplay it; the image, if any, shows until the first frame loads.
        <video src={video} poster={announcement.image_url ?? undefined} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" className="absolute inset-0 size-full object-cover" />
      ) : (
        announcement.image_url && <Image src={announcement.image_url} alt="" fill sizes="100vw" className="object-cover" />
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
