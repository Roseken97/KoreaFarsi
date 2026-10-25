import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/** A backslash in the path (scanners try /about\ and friends) makes the server look for a module that doesn't exist and fail with a 500. */
const hasBackslash = (path: string) => path.includes("\\") || /%5c/i.test(path);

export async function proxy(request: NextRequest) {
  if (hasBackslash(request.nextUrl.pathname)) return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return updateSession(request);
}

export const config = {
  matcher: [
    // Skip static assets, image optimisation and PWA files.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline|icons/|brand/|splash/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm)$).*)",
  ],
};
