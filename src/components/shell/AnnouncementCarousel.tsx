"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BlobTile, lessonTone, type LessonTone } from "@/components/courses/LessonCard";
import { ChevronIcon, SparkleIcon } from "@/components/icons";
import type { Announcement } from "@/lib/announcements/types";
import type { Locale } from "@/lib/i18n/config";

/** Multiple active announcements shown back-to-back: swipe/scroll-snap carousel with dot indicators. */
export function AnnouncementCarousel({ items, locale, height }: { items: Announcement[]; locale: Locale; height: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function onScroll() {
    const el = trackRef.current;
    if (!el) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }

  function goTo(i: number) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  // Auto-advance so users notice there's more than one announcement.
  useEffect(() => {
    if (items.length < 2) return;
    const id = setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % items.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, 3000);
    return () => clearInterval(id);
  }, [items.length]);

  return (
    <div className={`relative overflow-hidden rounded-hero bg-surface shadow-soft ${height}`}>
      <div ref={trackRef} onScroll={onScroll} className="flex h-full snap-x snap-mandatory overflow-x-auto scroll-smooth">
        {items.map((a, i) => (
          <Card key={a.id} announcement={a} locale={locale} tone={lessonTone(i)} />
        ))}
      </div>

      {items.length > 1 && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button key={i} onClick={() => goTo(i)} aria-label={`${i + 1}`} className={`h-[6px] rounded-full transition-all ${i === index ? "w-5 bg-ink" : "w-3 bg-ink/20"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ announcement, locale, tone }: { announcement: Announcement; locale: Locale; tone: LessonTone }) {
  const title = locale === "en" ? announcement.title_en || announcement.title : announcement.title;
  const body = locale === "en" ? announcement.body_en || announcement.body : announcement.body;
  const hasImage = Boolean(announcement.image_url);

  const inner = (
    <div className="relative h-full w-full shrink-0 snap-start overflow-hidden bg-surface">
      {hasImage && <Image src={announcement.image_url!} alt="" fill sizes="100vw" className="object-cover" />}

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
        // Text banner in the lesson-card language: a blob tile in this slide's tone, then title/body/CTA.
        <div className="relative flex h-full items-stretch gap-4 pe-5">
          <BlobTile tone={tone} icon={SparkleIcon} className="h-full w-[38%] max-w-40" iconSize={34} />
          <div className="flex min-w-0 flex-1 flex-col justify-center py-4">
            <p className="line-clamp-2 font-display text-lg leading-snug font-bold text-ink" dir="auto">
              {title}
            </p>
            {body && (
              <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-ink-soft" dir="auto">
                {body}
              </p>
            )}
            {announcement.href && (
              <span className="mt-2.5 inline-flex w-fit items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-soft" style={{ backgroundColor: tone.solid }}>
                {locale === "fa" ? "بیشتر بدانید" : "Learn more"}
                <ChevronIcon width={13} height={13} />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="h-full w-full shrink-0 snap-start">{announcement.href ? <Link href={announcement.href} className="block h-full">{inner}</Link> : inner}</div>
  );
}
