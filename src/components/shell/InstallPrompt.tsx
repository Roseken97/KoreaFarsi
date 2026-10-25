"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { InstallCta } from "@/components/homepage/InstallCta";
import { useI18n } from "@/lib/i18n/client";
import type { InstallPromptMode } from "@/lib/host";

/** Display modes an installed app runs in (desktop installs can be standalone, minimal-ui or window-controls-overlay). */
const INSTALLED_QUERIES = ["(display-mode: standalone)", "(display-mode: fullscreen)", "(display-mode: minimal-ui)", "(display-mode: window-controls-overlay)"];

function isInstalledApp() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return INSTALLED_QUERIES.some((q) => window.matchMedia(q).matches) || Boolean(nav.standalone) || document.referrer.startsWith("android-app://");
}

function subscribeDisplayMode(onChange: () => void) {
  const lists = INSTALLED_QUERIES.map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  return () => lists.forEach((l) => l.removeEventListener("change", onChange));
}

const noopSubscribe = () => () => {};

/** Browsers built into other apps (Telegram, Instagram, Facebook, WhatsApp…) can't install a web app. Best effort: some, like Telegram on iOS, look like plain Safari. */
const isInAppBrowser = () => /Telegram|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent);

/** The address the app was first opened with: the website's install link adds ?install=1, and /launch redirects away from it right after. */
let firstSearch: string | null = null;
function openedFromInstallLink() {
  firstSearch ??= window.location.search;
  return new URLSearchParams(firstSearch).get("install") === "1";
}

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

/** Paths that must work untouched: the sign-in callback has to finish before anything else. */
const OPEN_PATHS = ["/auth/callback"];

/**
 * Invites a browser tab on the app host to install the app. "soft" (default): the app works in the browser, with a
 * banner above the bottom nav and a full install sheet when the tab came from the website's install link or the
 * banner's button; both can be closed. "hard" (APP_REQUIRE_INSTALL=on): the sheet can't be closed, so only the
 * installed app gets through. Neither is a security boundary; data access is still decided by sign-in, licences and
 * the database. Nothing renders until the display mode is known, so the installed app never flashes it.
 */
export function InstallPrompt({ mode }: { mode: InstallPromptMode }) {
  const { m } = useI18n();
  const pathname = usePathname();
  const installed = useSyncExternalStore(subscribeDisplayMode, isInstalledApp, () => undefined);
  const inApp = useSyncExternalStore(noopSubscribe, isInAppBrowser, () => false);
  const askedForInstall = useSyncExternalStore(noopSubscribe, openedFromInstallLink, () => false);
  const quietBanner = useSyncExternalStore(noopSubscribe, bannerRecentlyClosed, () => true);
  const [sheet, setSheet] = useState<"auto" | "open" | "closed">("auto");
  const [bannerClosed, setBannerClosed] = useState(false);

  if (mode === "off" || installed !== false || OPEN_PATHS.some((p) => pathname.startsWith(p))) return null;

  const t = m.installGate;
  const hard = mode === "hard";
  const showSheet = hard || sheet === "open" || (sheet === "auto" && askedForInstall);

  if (showSheet) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 overflow-y-auto bg-[#140E26]/[0.97] px-6 py-10 text-center text-[#F4EEFF]"
      >
        <LogoMark size={72} priority />
        <h1 className="m-0 text-3xl font-black text-white">{t.title}</h1>
        <p className="m-0 max-w-md text-base leading-8 text-[#C9BEE3]">{hard ? t.body : t.softBody}</p>
        {inApp ? (
          <p className="m-0 max-w-md rounded-2xl border border-[#FFB72B]/40 bg-[#FFB72B]/10 p-4 text-sm leading-7 text-[#FFE3A8]">{t.inApp}</p>
        ) : (
          <InstallCta
            label={m.homepage.hero.download}
            iosTitle={m.homepage.hero.iosTitle}
            iosInstructions={m.marketing.hero.install.iosInstructions}
            closeLabel={m.homepage.hero.close}
            unavailable={<p className="m-0 max-w-md rounded-2xl border border-white/15 bg-white/[0.06] p-4 text-sm leading-7 text-[#E4DAF7]">{t.unsupported}</p>}
          />
        )}
        <p className="m-0 max-w-md text-sm leading-7 text-[#A99FC4]">{t.already}</p>
        {hard ? (
          <Link href={`${process.env.NEXT_PUBLIC_SITE_URL ?? "https://koreafarsi.ir"}/app`} className="text-sm font-bold text-[#6FF3EE] hover:underline">
            {t.website}
          </Link>
        ) : (
          <button type="button" onClick={() => setSheet("closed")} className="rounded-full border border-white/20 bg-white/[0.06] px-6 py-2.5 text-sm font-bold text-white hover:bg-white/[0.12]">
            {t.continueBrowser}
          </button>
        )}
      </div>
    );
  }

  if (quietBanner || bannerClosed) return null;

  function closeBanner() {
    setBannerClosed(true);
    try {
      window.localStorage.setItem(BANNER_KEY, String(Date.now()));
    } catch {
      // Private mode or blocked storage: the banner just comes back on the next visit.
    }
  }

  return (
    <div className="fixed inset-x-0 bottom-28 z-40 mx-auto max-w-app px-3">
      <div role="region" aria-label={t.title} className="flex items-center gap-3 rounded-hero border border-line/60 bg-ink px-4 py-3 text-white shadow-lift">
        <LogoMark size={32} />
        <p className="m-0 min-w-0 flex-1 text-[13px] leading-5">{t.banner}</p>
        <button type="button" onClick={() => setSheet("open")} className="shrink-0 rounded-full bg-[#34D399] px-4 py-1.5 text-sm font-black text-[#052E1C]">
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
