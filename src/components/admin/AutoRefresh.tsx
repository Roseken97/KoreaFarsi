"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

/** Re-reads the page's server data every `seconds` and when the tab comes back, with a manual button and the time of the last update. */
export function AutoRefresh({ seconds = 60, renderedAt }: { seconds?: number; renderedAt: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => start(() => router.refresh());
    const timer = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, seconds * 1000);
    const onVisible = () => !document.hidden && refresh();
    const tick = window.setInterval(() => setNow(Date.now()), 10_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, seconds]);

  const ago = Math.max(0, Math.round((now - new Date(renderedAt).getTime()) / 1000));
  return (
    <div className="flex items-center gap-3 text-xs text-ink-soft">
      <span>
        {pending ? "Updating…" : `Updated ${ago < 10 ? "just now" : ago < 60 ? `${ago}s ago` : `${Math.round(ago / 60)} min ago`}`} · refreshes every {seconds}s
      </span>
      <button type="button" onClick={() => start(() => router.refresh())} disabled={pending} className="rounded-full border border-line px-3 py-1 font-medium hover:bg-cream disabled:opacity-50">
        Refresh now
      </button>
    </div>
  );
}
