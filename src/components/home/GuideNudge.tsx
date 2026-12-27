"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const SEEN_KEY = "kf_app_guide_seen";

/** Highlights the app guide once for a newly registered learner. */
export function GuideNudge({ href, label, children, compact = false }: { href: string; label: string; children: ReactNode; compact?: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setVisible(localStorage.getItem(SEEN_KEY) !== "1");
      } catch {
        setVisible(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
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
        className={compact ? "iconbtn" : `relative grid size-10 place-items-center rounded-full border bg-surface text-ink-soft shadow-soft transition hover:text-ink ${visible ? "border-violet text-violet-deep ring-4 ring-violet/20 animate-pulse" : "border-line"}`}
      >
        {children}
        {visible && <span className={compact ? "kf-home-notification-dot" : "absolute -end-0.5 -top-0.5 size-3 rounded-full bg-violet ring-2 ring-surface"} aria-hidden="true" />}
      </Link>
    </div>
  );
}
