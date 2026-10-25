"use client";

/**
 * The browser's install prompt, captured as early as possible: the root layout's inline script (EARLY_INSTALL_SCRIPT)
 * stores the beforeinstallprompt event on window before React loads, so a button can open the device's install
 * window on the first tap. Chrome and Edge (Android, desktop) fire it; Safari and Firefox never do.
 */
export type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

type KfWindow = Window & { __kfInstall?: InstallEvent | null };

export const EARLY_INSTALL_SCRIPT =
  "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__kfInstall=e;window.dispatchEvent(new Event('kf-installable'))});" +
  "window.addEventListener('appinstalled',function(){window.__kfInstall=null;window.dispatchEvent(new Event('kf-installed'))});";

export const installEvent = () => (window as KfWindow).__kfInstall ?? null;

/** Resolves with the install event once the browser offers it, or null after `ms`. */
export function waitForInstallEvent(ms: number): Promise<InstallEvent | null> {
  const now = installEvent();
  if (now) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener("kf-installable", done);
      clearTimeout(timer);
      resolve(installEvent());
    };
    const timer = setTimeout(done, ms);
    window.addEventListener("kf-installable", done);
  });
}

/** Opens the device's install window. "accepted" | "dismissed" | "unavailable" (this browser can't install right now). */
export async function promptInstall(waitMs = 3000): Promise<"accepted" | "dismissed" | "unavailable"> {
  const event = await waitForInstallEvent(waitMs);
  if (!event) return "unavailable";
  await event.prompt();
  const { outcome } = await event.userChoice;
  (window as KfWindow).__kfInstall = null;
  return outcome;
}

const INSTALLED_QUERIES = ["(display-mode: standalone)", "(display-mode: fullscreen)", "(display-mode: minimal-ui)", "(display-mode: window-controls-overlay)"];

/** Running as the installed app (any platform). */
export function isInstalledApp() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return INSTALLED_QUERIES.some((q) => window.matchMedia(q).matches) || Boolean(nav.standalone) || document.referrer.startsWith("android-app://");
}

export function subscribeDisplayMode(onChange: () => void) {
  const lists = INSTALLED_QUERIES.map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  return () => lists.forEach((l) => l.removeEventListener("change", onChange));
}

/** iPhone/iPad: no install prompt, only Share → Add to Home Screen (iPadOS also reports itself as a Mac with touch). */
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Browsers built into other apps (Telegram, Instagram, Facebook, WhatsApp…) can't install a web app. Best effort. */
export const isInAppBrowser = () => /Telegram|Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent);
