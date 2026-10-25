/**
 * Website and app on one codebase and one database, told apart by the host name.
 *
 * Set APP_HOST (e.g. "app.koreafarsi.ir") to turn the split on. Then:
 *   - APP_HOST (and any *.vercel.app preview) is the app: the phone-width shell with the bottom nav.
 *   - every other host (koreafarsi.ir, www.…) is the website: the same pages that live in the (app)
 *     group (account, tickets, licence, admin panels…) are shown in the website's shell, and the
 *     learning sections (courses, lessons, planner, dictionary…) hand the visitor over to APP_HOST.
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

/** Where the website sends this path, as { host } for another host or { path } for another page; null = serve it here. */
export function siteRedirect(path: string): { toApp: true } | { path: string } | null {
  if (SITE_TWINS[path]) return { path: SITE_TWINS[path] };
  if (APP_ONLY_PREFIXES.some((p) => under(path, p))) return { toApp: true };
  return null;
}
