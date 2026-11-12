import { NextResponse, type NextRequest } from "next/server";
import { hostShell } from "@/lib/host";
import { updateSession } from "@/lib/supabase/proxy";

/** A backslash in the path (scanners try /about\ and friends) makes the server look for a module that doesn't exist and fail with a 500. */
const hasBackslash = (path: string) => path.includes("\\") || /%5c/i.test(path);

export async function proxy(request: NextRequest) {
  if (hasBackslash(request.nextUrl.pathname)) return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  // Only the app can be installed. The website host has no web app manifest, so browsers offer no install there.
  if (hostShell(request.headers.get("host")) === "site" && request.nextUrl.pathname === "/manifest.webmanifest") {
    return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    // Skip static assets, image optimisation and PWA files (the manifest is checked above, per host).
    "/((?!_next/static|_next/image|favicon.ico|sw.js|offline|icons/|brand/|splash/|pdfjs/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|mjs)$).*)",
  ],
};
