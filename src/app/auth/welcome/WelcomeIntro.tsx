"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { LanguageSwitch } from "@/components/shell/LanguageSwitch";
import { useI18n } from "@/lib/i18n/client";

const GLASS_BUTTON =
  "inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full border border-white/45 bg-[#140E26]/35 text-[15px] font-semibold text-white no-underline shadow-[0_10px_30px_-12px_rgb(20_14_38/0.6)] backdrop-blur-xl transition hover:bg-[#140E26]/50 active:scale-[0.98]";

/**
 * Sign-in entry: the Seoul film (no sound) fills the screen, with frosted glass buttons for
 * Create account, Log in and Google sitting a little above the middle. Stays on the poster
 * frame under prefers-reduced-motion.
 */
export function WelcomeIntro() {
  const { m } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().catch(() => {});
  }, []);

  return (
    <div className="min-h-dvh bg-white md:grid md:place-items-center md:bg-cream-deep md:p-8">
      <div className="kf-stagger relative h-dvh max-h-dvh w-full overflow-hidden bg-[#1d1830] md:h-[min(860px,calc(100dvh-4rem))] md:max-w-[420px] md:rounded-[2rem] md:shadow-lift">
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
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#140E26]/30 via-transparent to-[#140E26]/50" />

        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-end px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
          <LanguageSwitch glass />
        </div>

        <nav className="absolute inset-x-0 top-[56dvh] z-10 flex flex-col gap-3 px-6">
          <div className="grid grid-cols-2 gap-3">
            <Link href="/auth/signup" className={`${GLASS_BUTTON} h-14 px-3 text-center leading-tight`}>
              {m.welcome.createAccount}
            </Link>
            <Link href="/auth/login" className={`${GLASS_BUTTON} h-14`}>
              {m.welcome.login}
            </Link>
          </div>
          <div className="my-2 flex items-center gap-3 text-xs font-medium text-white/85">
            <span aria-hidden="true" className="h-px flex-1 bg-white/40" />
            {m.common.or}
            <span aria-hidden="true" className="h-px flex-1 bg-white/40" />
          </div>
          <GoogleButton next="/home" glass onError={setError} />
          {error && (
            <p role="alert" className="m-0 rounded-2xl bg-black/30 px-4 py-2 text-center text-sm text-white backdrop-blur">
              {error}
            </p>
          )}
        </nav>
      </div>
    </div>
  );
}
