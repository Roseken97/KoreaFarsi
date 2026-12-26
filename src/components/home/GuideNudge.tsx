"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const SEEN_KEY = "kf_app_guide_seen";

/** Highlights the app guide once for a newly registered learner. */
export function GuideNudge({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from browser-only storage
      setVisible(localStorage.getItem(SEEN_KEY) !== "1");
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage unavailable; show the same default
      setVisible(true);
    }
  }, []);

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
