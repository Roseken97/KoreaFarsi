/**
 * Website and app on one codebase and one database, told apart by the host name.
 *
 * Set APP_HOST (e.g. "app.koreafarsi.ir") to turn the split on. Then:
 *   - APP_HOST (and any *.vercel.app preview) is the app: the phone-width shell with the bottom nav.
 *   - every other host (koreafarsi.ir, www.…) is the website: the same pages that live in the (app)
 *     group (account, tickets, licence, admin panels…) are shown in the website's shell. The learning
 *     sections (courses, lessons, planner, dictionary…) do not open there: they lead to the install page
 *     (/app), because the app is entered only through its install link.
 *   - on APP_HOST itself, a normal browser tab shows an install gate; only the installed app (standalone
 *     display mode) gets through. APP_REQUIRE_INSTALL=off turns the gate off.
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

/** Where the website sends this path instead (a twin page or the install page); null = serve it here. */
export function siteRedirect(path: string): string | null {
  if (SITE_TWINS[path]) return SITE_TWINS[path];
  if (APP_ONLY_PREFIXES.some((p) => under(path, p))) return INSTALL_PATH;
  return null;
}

/** True when browser tabs on this host must install the app first (the app host, unless APP_REQUIRE_INSTALL=off). */
export function installGateHost(host: string | null | undefined): boolean {
  return Boolean(APP_HOST) && (host ?? "").trim().toLowerCase() === APP_HOST && process.env.APP_REQUIRE_INSTALL !== "off";
}

/** Where the website's install button goes: the app host, where the browser can really install the app (null with the split off). */
export function installUrl(): string | null {
  if (!APP_HOST) return null;
  return `${process.env.NODE_ENV === "production" ? "https" : "http"}://${APP_HOST}/launch`;
}
