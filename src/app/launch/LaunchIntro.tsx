"use client";

import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { LanguageSwitch } from "@/components/shell/LanguageSwitch";
import { useI18n } from "@/lib/i18n/client";

/**
 * The app's first screen: the Seoul film across the top, Create account and Log in beneath it.
 * The film loops muted (browsers allow autoplay only without sound); a small button turns its sound on.
 * Stays on the poster frame under prefers-reduced-motion.
 */
export function LaunchIntro() {
  const { m } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().catch(() => {});
  }, []);

  function unmute() {
    if (!video.current) return;
    video.current.muted = false;
    setMuted(false);
  }

  return (
    <div className="min-h-dvh bg-white md:grid md:place-items-center md:bg-cream-deep md:p-8">
      <div className="kf-stagger relative flex h-dvh max-h-dvh w-full flex-col overflow-hidden bg-white md:h-[min(860px,calc(100dvh-4rem))] md:max-w-[420px] md:rounded-[2rem] md:shadow-lift">
        <section className="relative h-[62dvh] min-h-[360px] shrink-0 overflow-hidden rounded-b-[2rem] bg-[#1d1830]">
          <video
            ref={video}
            src="/launch/intro.mp4"
            poster="/launch/intro-poster.jpg"
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            className="absolute inset-0 size-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#140E26]/35 via-transparent to-[#140E26]/30" />

          <div className="absolute inset-x-0 top-0 flex items-center justify-end px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
            <LanguageSwitch />
          </div>

          {muted && (
            <button
              type="button"
              onClick={unmute}
              aria-label={m.splash.sound}
              className="absolute end-5 bottom-5 grid size-11 place-items-center rounded-full bg-white/70 text-ink shadow-soft backdrop-blur"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                <path d="m16 9.5 5 5M21 9.5l-5 5" />
              </svg>
            </button>
          )}
        </section>

        <nav className="flex flex-1 flex-col justify-center gap-3 px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <ButtonLink href="/auth/signup" variant="navy" className="h-14">
            {m.welcome.createAccount}
          </ButtonLink>
          <ButtonLink
            href="/auth/login"
            variant="ghost"
            className="h-14 rounded-full! bg-white text-ink no-underline! shadow-[0_10px_26px_-14px_rgb(30_35_64/0.35)] hover:bg-white/80"
          >
            {m.welcome.login}
          </ButtonLink>
        </nav>
      </div>
    </div>
  );
}
