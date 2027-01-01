/**
 * Website and app on one codebase and one database, told apart by the host name.
 *
 * Set APP_HOST (e.g. "app.koreafarsi.ir") to turn the split on. Then:
 *   - APP_HOST (and any *.vercel.app preview) is the app: the phone-width shell with the bottom nav.
 *   - every other host (koreafarsi.ir, www.…) is the website: the same pages that live in the (app)
 *     group (account, tickets, licence, admin panels…) are shown in the website's shell. The learning
 *     sections (courses, lessons, planner, dictionary…) do not open there: they lead to the install page
 *     (/app), because the app is entered only through its install link.
 *   - on APP_HOST itself the app also works in a normal browser tab, with an invitation to install it
 *     (a banner, and a full install sheet when opened from an install link). APP_REQUIRE_INSTALL=on makes
 *     the sheet a wall that only the installed app gets past.
 * With APP_HOST unset nothing changes: one host, always the app shell.
 *
 * Plain module (no server-only) because the proxy uses it too.
 */
export type Shell = "app" | "site";

export const APP_HOST = (process.env.APP_HOST ?? "").trim().toLowerCase();

export function hostShell(host: string | null | undefined): Shell {
  if (!APP_HOST) return "app";
  const h = (host ?? "").trim().toLowerCase();
  if (h === APP_HOST || h.endsWith(".vercel.app")) return "app";
  return "site";
}

/** Sections that exist only in the app: on the website they open on APP_HOST. */
const APP_ONLY_PREFIXES = ["/courses", "/home", "/planner", "/dictionary", "/ai-hub", "/korea-life", "/library", "/launch", "/onboarding", "/notifications"];

/** App screens that have a website twin: the website sends visitors to that instead. */
const SITE_TWINS: Record<string, string> = {
  "/auth/login": "/login",
  "/auth/signup": "/signup",
  "/auth/welcome": "/login",
  "/bookstore": "/shop/books",
  "/shop/bookstore": "/shop",
};

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** The website's page about the app and its install button. */
export const INSTALL_PATH = "/app";

/**
 * The start address of apps installed from the website before the split. On the website it opens the install page
 * with a "the app has moved" notice, which is how those old installs are moved to the app host.
 */
export const OLD_INSTALL_START = "/launch";

/** The app host's install page: one button that opens the device's install window. */
export const APP_INSTALL_PATH = "/install";

/** On the website, the page old installed apps start on: it opens the new app inside them (src/app/continue). */
export const OLD_INSTALL_CONTINUE = "/continue";

/**
 * Where the website sends this path instead; null = serve it here. A full URL means the app host's install page:
 * app-only sections lead straight to it ("Install the app"). Apps installed from the website before the split start
 * at /launch and go to /continue, which keeps them working by opening the new app in the same window.
 */
export function siteRedirect(path: string): string | null {
  if (path === OLD_INSTALL_START) return OLD_INSTALL_CONTINUE;
  if (path === APP_INSTALL_PATH) return installUrl();
  if (SITE_TWINS[path]) return SITE_TWINS[path];
  // Preserve the destination when a paid course is opened from the website.
  if (under(path, "/courses") && APP_HOST) return `${process.env.NODE_ENV === "production" ? "https" : "http"}://${APP_HOST}${path}`;
  if (APP_ONLY_PREFIXES.some((p) => under(path, p))) return installUrl();
  return null;
}

export type InstallPromptMode = "off" | "soft" | "hard";

/** How a browser tab on this host is asked to install the app: not at all (website, previews), invited (app host), or walled (APP_REQUIRE_INSTALL=on). */
export function installPromptMode(host: string | null | undefined): InstallPromptMode {
  if (!APP_HOST || (host ?? "").trim().toLowerCase() !== APP_HOST) return "off";
  return process.env.APP_REQUIRE_INSTALL === "on" ? "hard" : "soft";
}

/** The app host's install page (where the browser can really install the app); null with the split off. `update` labels it for people moving from the old app. */
export function installUrl(update = false): string | null {
  if (!APP_HOST) return null;
  return `${process.env.NODE_ENV === "production" ? "https" : "http"}://${APP_HOST}${APP_INSTALL_PATH}${update ? "?update=1" : ""}`;
}
