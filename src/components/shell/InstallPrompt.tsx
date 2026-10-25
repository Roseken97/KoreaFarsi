"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useI18n } from "@/lib/i18n/client";
import type { InstallPromptMode } from "@/lib/host";
import { isIOS, isInAppBrowser, isInstalledApp, promptInstall, subscribeDisplayMode } from "@/lib/install-client";

const noopSubscribe = () => () => {};

const BANNER_KEY = "kf_install_banner_closed";
const BANNER_QUIET_MS = 7 * 24 * 60 * 60 * 1000;

/** True while the banner was closed less than a week ago (stored in this browser only). */
function bannerRecentlyClosed() {
  try {
    const at = Number(window.localStorage.getItem(BANNER_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < BANNER_QUIET_MS;
  } catch {
    return false;
  }
}

/** Paths that must work untouched: the sign-in callback, and the install page itself. */
const OPEN_PATHS = ["/auth/callback", "/install"];

/**
 * Asks a browser tab on the app host to install the app. "soft" (default): a closable banner above the bottom nav
 * whose button opens the device's install window right away (or the install page, where the browser can't).
 * "hard" (APP_REQUIRE_INSTALL=on): every page sends the tab to the install page. Nothing shows in the installed app.
 */
export function InstallPrompt({ mode }: { mode: InstallPromptMode }) {
  const { m } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const installed = useSyncExternalStore(subscribeDisplayMode, isInstalledApp, () => undefined);
  const quietBanner = useSyncExternalStore(noopSubscribe, bannerRecentlyClosed, () => true);
  const [bannerClosed, setBannerClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const open = OPEN_PATHS.some((p) => pathname.startsWith(p));
  const wall = mode === "hard" && installed === false && !open;

  useEffect(() => {
    if (wall) router.replace("/install");
  }, [wall, router]);

  if (mode !== "soft" || installed !== false || open || quietBanner || bannerClosed) return null;

  async function install() {
    // In-app browsers and iPhones need the install page's instructions; elsewhere the install window opens right here.
    if (isInAppBrowser() || isIOS()) return router.push("/install");
    setBusy(true);
    const outcome = await promptInstall(1500);
    setBusy(false);
    if (outcome === "unavailable") router.push("/install");
    if (outcome === "accepted") setBannerClosed(true);
  }

  function closeBanner() {
    setBannerClosed(true);
    try {
      window.localStorage.setItem(BANNER_KEY, String(Date.now()));
    } catch {
      // Private mode or blocked storage: the banner just comes back on the next visit.
    }
  }

  const t = m.installGate;
  return (
    <div className="fixed inset-x-0 bottom-28 z-40 mx-auto max-w-app px-3">
      <div role="region" aria-label={m.installScreen.titleInstall} className="flex items-center gap-3 rounded-hero border border-line/60 bg-ink px-4 py-3 text-white shadow-lift">
        <LogoMark size={32} />
        <p className="m-0 min-w-0 flex-1 text-[13px] leading-5">{t.banner}</p>
        <button type="button" onClick={install} disabled={busy} className="shrink-0 rounded-full bg-[#34D399] px-4 py-1.5 text-sm font-black text-[#052E1C] disabled:opacity-70">
          {t.bannerCta}
        </button>
        <button type="button" onClick={closeBanner} aria-label={t.dismiss} className="grid size-8 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
