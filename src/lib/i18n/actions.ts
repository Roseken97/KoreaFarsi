"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, isLocale } from "./config";

export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    // Shared with the app host when the sign-in is (NEXT_PUBLIC_COOKIE_DOMAIN).
    domain: process.env.NEXT_PUBLIC_COOKIE_DOMAIN || undefined,
  });
}
