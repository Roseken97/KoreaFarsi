"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const SEEN_KEY = "kf_app_guide_seen";

/** Highlights the app guide once for a newly registered learner. */
export function GuideNudge({ href, label, isNewUser, children }: { href: string; label: string; isNewUser: boolean; children: ReactNode }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isNewUser) return;
    try {
      setVisible(localStorage.getItem(SEEN_KEY) !== "1");
    } catch {
      setVisible(true);
    }
  }, [isNewUser]);

  function openGuide() {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // The guide still opens when storage is unavailable.
    }
    setVisible(false);
  }

  return (
    <div className="relative">
      {visible && (
        <span className="pointer-events-none absolute end-1/2 top-full z-20 mt-3 w-max max-w-48 translate-x-1/2 rounded-2xl bg-ink px-3 py-2 text-center text-[11px] font-semibold leading-5 text-white shadow-lift">
          {label}
          <span className="absolute -top-1 end-1/2 size-2 -translate-x-1/2 rotate-45 bg-ink" aria-hidden="true" />
        </span>
      )}
      <Link
        href={href}
        aria-label={label}
        onClick={openGuide}
        className={`relative grid size-10 place-items-center rounded-full border bg-surface text-ink-soft shadow-soft transition hover:text-ink ${visible ? "border-violet text-violet-deep ring-4 ring-violet/20 animate-pulse" : "border-line"}`}
      >
        {children}
        {visible && <span className="absolute -end-0.5 -top-0.5 size-3 rounded-full bg-violet ring-2 ring-surface" aria-hidden="true" />}
      </Link>
    </div>
  );
}
