"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { fmt } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { hasOnboarded } from "@/lib/onboarding";
import type { ReleaseNotice } from "@/lib/updates/types";

const SEEN_KEY = "kf_release_seen";
const SINCE_KEY = "kf_updates_since";
const LATER_KEY = "kf_release_later";
const CHECK_EVERY_MS = 15 * 60 * 1000;
/** People who used the app before update notices existed are counted from this date, so they see the first release too. */
const UPDATES_EPOCH = "2026-10-25T00:00:00.000Z";

function read(storage: () => Storage, key: string) {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: string) {
  try {
    storage().setItem(key, value);
  } catch {
    // Private mode or blocked storage: the notice may simply show again.
  }
}

/**
 * "New update" sheet in the app. It asks /api/app-update for the newest published release (on start, when the app
 * comes back to the foreground, and every 15 minutes) and shows it once to anyone who started using the app before
 * it was published. "Update" reloads the app, which loads the latest deployment (the service worker never caches
 * pages); "Later" hides it for this session unless the release is mandatory.
 */
export function UpdatePrompt() {
  const { m } = useI18n();
  const t = m.appUpdates.prompt;
  const [release, setRelease] = useState<ReleaseNotice | null>(null);
  const [hidden, setHidden] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    // Brand-new users start counting now; people who already used the app start from the epoch.
    if (!read(() => localStorage, SINCE_KEY)) write(() => localStorage, SINCE_KEY, hasOnboarded() ? UPDATES_EPOCH : new Date().toISOString());
    let alive = true;
    const check = async () => {
      try {
        const res = await fetch("/api/app-update", { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as { release: ReleaseNotice | null };
        if (alive) setRelease(body.release);
      } catch {
        // Offline: try again later.
      }
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  if (!release || hidden) return null;
  const since = read(() => localStorage, SINCE_KEY) ?? new Date().toISOString();
  const unseen = read(() => localStorage, SEEN_KEY) !== release.id && release.publishedAt > since;
  const postponed = !release.mandatory && read(() => sessionStorage, LATER_KEY) === release.id;
  if (!unseen || postponed) return null;

  async function update() {
    setUpdating(true);
    write(() => localStorage, SEEN_KEY, release!.id);
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      await registration?.update();
    } catch {
      // No service worker: the reload alone gets the new version.
    }
    window.location.reload();
  }

  function later() {
    write(() => sessionStorage, LATER_KEY, release!.id);
    setHidden(true);
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/40 p-3 backdrop-blur-sm sm:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby="kf-update-title" className="w-full max-w-app rounded-hero bg-surface p-6 shadow-lift">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-teal-deep">{t.badge}</span>
          <span className="text-xs text-ink-soft" dir="ltr">
            {fmt(t.version, { version: release.version })}
          </span>
        </div>
        <h2 id="kf-update-title" className="mt-3 font-display text-xl font-semibold text-ink" dir="auto">
          {release.title}
        </h2>
        {release.notes && (
          <p className="mt-2 max-h-60 overflow-y-auto text-[15px] leading-7 whitespace-pre-line text-ink-soft" dir="auto">
            {release.notes}
          </p>
        )}
        {release.mandatory && <p className="mt-3 text-[13px] font-medium text-blush">{t.mandatory}</p>}
        <div className="mt-5 flex flex-col gap-2">
          <Button type="button" onClick={update} loading={updating}>
            {t.update}
          </Button>
          {!release.mandatory && (
            <Button type="button" variant="ghost" onClick={later} disabled={updating}>
              {t.later}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
