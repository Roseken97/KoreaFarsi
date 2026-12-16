import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEVICE_COOKIE, VERIFY_DEVICE_PATH } from "@/lib/devices/limits";
import { APP_HOST, hostShell, siteRedirect } from "@/lib/host";
import { COOKIE_OPTIONS, SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";
import { SESSION_ONLY_COOKIE, applyRememberPolicy } from "./remember";

/** Routes that require a signed-in user. Everything else is open to guests. */
const PROTECTED_PREFIXES = ["/account", "/admin", "/library", "/planner", "/my-account"];

/** Auth pages a signed-in user has no reason to see. */
const GUEST_ONLY_PATHS = ["/auth/welcome", "/auth/login", "/auth/signup"];

/** The website's own auth pages: guests go to /login, signed-in visitors to /my-account. */
const SITE_GUEST_ONLY_PATHS = ["/login", "/signup", "/forgot-password"];

const ADMIN_MFA_PATH = "/admin/mfa";

/** Holds the session id that last passed device_check(), so the check runs at most once a minute. */
const DEVICE_OK_COOKIE = "kf_device_ok";
/** Holds the session id that device_check() last found on an unactivated device, so the rest of the app skips the check for a minute. */
const DEVICE_UNVERIFIED_COOKIE = "kf_device_unverified";

/**
 * Where the licence applies: inside a course (its page, lessons and their files, whose server actions post to these
 * same paths). The course list and the rest of the app work on any device; only entering a course asks an
 * unactivated device for the licence code.
 */
const isLicensedPath = (path: string) => /^\/courses\/[^/]+/.test(path);
const DEVICE_CHECK_SECONDS = 60;

// Mirrors LOCALE_COOKIE / LOCALES in lib/i18n/config (not imported: that module pulls in every message file).
const LOCALE_COOKIE = "kf_locale";
const isLocale = (v: string | null): v is "en" | "fa" => v === "en" || v === "fa";

export async function updateSession(request: NextRequest) {
  // `?lang=fa|en` picks the UI language for this and later visits (crawlers rely on it,
  // since they never keep the cookie).
  const lang = request.nextUrl.searchParams.get("lang");
  if (isLocale(lang)) request.cookies.set(LOCALE_COOKIE, lang);

  // Website host: learning sections open on the app host, app screens with a website twin go to the twin.
  const shell = hostShell(request.headers.get("host"));
  if (APP_HOST && shell === "site") {
    const target = siteRedirect(request.nextUrl.pathname);
    if (target) {
      if (/^https?:\/\//.test(target)) return NextResponse.redirect(target);
      const url = request.nextUrl.clone();
      const [path, query] = target.split("?");
      url.pathname = path;
      if (query !== undefined) url.search = `?${query}`;
      return NextResponse.redirect(url);
    }
  }
  // The app host has no marketing page: its root is the app's start screen.
  if (APP_HOST && (request.headers.get("host") ?? "").toLowerCase() === APP_HOST && request.nextUrl.pathname === "/" && !request.nextUrl.searchParams.has("code")) {
    const url = request.nextUrl.clone();
    url.pathname = "/launch";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });
  if (isLocale(lang)) response.cookies.set(LOCALE_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", domain: COOKIE_OPTIONS?.domain });

  // Supabase falls back to the Site URL (the marketing page) when the
  // requested redirectTo isn't on its allow list, so an OAuth code can land on
  // "/". Hand it to the auth callback so the user ends up in the app.
  const { pathname: path, searchParams } = request.nextUrl;
  if (path === "/" && searchParams.has("code")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    if (!searchParams.has("next")) url.searchParams.set("next", "/home");
    return NextResponse.redirect(url);
  }

  if (!isSupabaseConfigured) return response;

  const sessionOnly = request.cookies.get(SESSION_ONLY_COOKIE)?.value === "1";

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        if (isLocale(lang)) response.cookies.set(LOCALE_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", domain: COOKIE_OPTIONS?.domain });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, applyRememberPolicy(options, sessionOnly)),
        );
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Refreshes an expired session. Must run before any redirect decision.
  const { data } = await supabase.auth.getClaims();
  // getClaims() may refresh the Supabase session and rebuild the response; restore the
  // persistent device cookie afterward so a normal logout/login is not treated as a new device.
  setDeviceCookie();
  let isSignedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  // Account licence (migrations 0025, 0026, 0031, 0032): a licensed account enters its courses only on its activated devices;
  // another browser enters the licence code first. The rest of the app is open on any device.
  const deviceId = request.cookies.get(DEVICE_COOKIE)?.value || crypto.randomUUID();
  const sessionId = typeof data?.claims?.session_id === "string" ? data.claims.session_id : "";
  const secure = request.nextUrl.protocol === "https:";
  const setDeviceCookie = () => {
    if (!request.cookies.get(DEVICE_COOKIE)) {
      response.cookies.set(DEVICE_COOKIE, deviceId, { path: "/", maxAge: 60 * 60 * 24 * 365 * 2, sameSite: "lax", httpOnly: true, secure, domain: COOKIE_OPTIONS?.domain });
    }
  };
  setDeviceCookie();
  let deviceChecked = false;
  // The website host has no licensed content (purchases, account, support), so it skips the device lock; the app host enforces it.
  const licensedArea = isLicensedPath(pathname);
  const knownUnverified = request.cookies.get(DEVICE_UNVERIFIED_COOKIE)?.value === sessionId;
  if (isSignedIn && sessionId && shell !== "site" && request.cookies.get(DEVICE_OK_COOKIE)?.value !== sessionId && (licensedArea || !knownUnverified)) {
    const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip");
    const { data: status, error } = await supabase.rpc("device_check", {
      p_device_id: deviceId,
      p_ip: ip,
      p_user_agent: request.headers.get("user-agent"),
    });
    // Fails open (e.g. migration 0025 not run yet) so a database hiccup never locks everyone out.
    if (error) console.error("device_check failed", error.message);
    if (status === "superseded") {
      await supabase.auth.signOut({ scope: "local" });
      setDeviceCookie(); // signOut rebuilt the response
      isSignedIn = false;
      response.cookies.set(DEVICE_OK_COOKIE, "", { path: "/", maxAge: 0 });
      if (!pathname.startsWith("/api/") && !GUEST_ONLY_PATHS.includes(pathname) && !SITE_GUEST_ONLY_PATHS.includes(pathname)) {
        const site = pathname.startsWith("/my-account") || SITE_GUEST_ONLY_PATHS.includes(pathname);
        return redirectPreservingCookies(request, response, site ? "/login" : "/auth/login", pathname, "other_device");
      }
    } else if (status === "unverified") {
      response.cookies.set(DEVICE_UNVERIFIED_COOKIE, sessionId, { path: "/", maxAge: DEVICE_CHECK_SECONDS, sameSite: "lax", httpOnly: true, secure });
      // Only a course needs the licence: everywhere else an unactivated device just carries on.
      if (licensedArea) return redirectPreservingCookies(request, response, VERIFY_DEVICE_PATH, pathname);
    } else {
      deviceChecked = !error;
    }
  }
  if (deviceChecked) {
    response.cookies.set(DEVICE_OK_COOKIE, sessionId, { path: "/", maxAge: DEVICE_CHECK_SECONDS, sameSite: "lax", httpOnly: true, secure });
    if (knownUnverified) response.cookies.set(DEVICE_UNVERIFIED_COOKIE, "", { path: "/", maxAge: 0 });
  }

  if (!isSignedIn && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    return redirectPreservingCookies(request, response, pathname.startsWith("/my-account") || shell === "site" ? "/login" : "/auth/login", pathname);
  }

  // Admins finish the second factor (authenticator code) before any /admin page.
  // Pages and actions re-check this through getAdminUser(); this only sends them to the right screen.
  if (isSignedIn && pathname.startsWith("/admin") && !pathname.startsWith(ADMIN_MFA_PATH) && process.env.ADMIN_MFA !== "off") {
    const email = String(data?.claims?.email ?? "").toLowerCase();
    const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
    if (email && admins.includes(email) && data?.claims?.aal !== "aal2") {
      return redirectPreservingCookies(request, response, ADMIN_MFA_PATH, pathname);
    }
  }

  if (isSignedIn && GUEST_ONLY_PATHS.includes(pathname)) {
    return redirectPreservingCookies(request, response, "/home");
  }
  if (isSignedIn && SITE_GUEST_ONLY_PATHS.includes(pathname)) {
    return redirectPreservingCookies(request, response, "/my-account");
  }

  if (shell === "site") shareLegacyCookies(request, response, secure, sessionOnly);
  return response;
}

/** Set (domain-wide) once a browser's older website-only cookies have been moved; see shareLegacyCookies. */
const SHARED_MARKER = "kf_shared";
const isLegacyCookie = (name: string) => name === DEVICE_COOKIE || name === LOCALE_COOKIE || name === SESSION_ONLY_COOKIE || /^sb-.+-auth-token/.test(name);

/**
 * Moves a browser's cookies from before the website/app split (set for koreafarsi.ir only) to the shared domain, once,
 * so the app host sees the same sign-in and, above all, the same device id: an app reinstalled from the app host on the
 * same phone or computer (same browser profile) is then still the licence's activated device instead of a new one.
 * Each cookie is copied with the shared domain and its host-only copy deleted, so the two never disagree later.
 * Runs on the website host only, as the last step: the deletions are raw Set-Cookie headers that a later
 * response.cookies change would drop.
 */
function shareLegacyCookies(request: NextRequest, response: NextResponse, secure: boolean, sessionOnly: boolean) {
  const domain = COOKIE_OPTIONS?.domain;
  if (!domain || request.cookies.get(SHARED_MARKER)) return;
  const legacy = request.cookies.getAll().filter((c) => isLegacyCookie(c.name));
  for (const { name, value } of legacy) {
    // Supabase may have just written a fresher token in this response (already domain-wide); keep that one.
    if (!response.cookies.get(name)) {
      const lifetime =
        name === DEVICE_COOKIE ? 60 * 60 * 24 * 365 * 2 : name === LOCALE_COOKIE ? 60 * 60 * 24 * 365 : name === SESSION_ONLY_COOKIE || sessionOnly ? undefined : 60 * 60 * 24 * 400;
      response.cookies.set(name, value, { path: "/", sameSite: "lax", secure, domain, httpOnly: name === DEVICE_COOKIE, ...(lifetime ? { maxAge: lifetime } : {}) });
    }
  }
  response.cookies.set(SHARED_MARKER, "1", { path: "/", sameSite: "lax", secure, domain, maxAge: 60 * 60 * 24 * 365 * 2 });
  for (const { name } of legacy) {
    response.headers.append("Set-Cookie", `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${secure ? "; Secure" : ""}`);
  }
}

function redirectPreservingCookies(
  request: NextRequest,
  response: NextResponse,
  to: string,
  next?: string,
  error?: string,
) {
  const url = request.nextUrl.clone();
  url.pathname = to;
  url.search = "";
  if (next) url.searchParams.set("next", next);
  if (error) url.searchParams.set("error", error);
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
