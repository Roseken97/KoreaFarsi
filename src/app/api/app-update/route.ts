import { NextResponse } from "next/server";
import { getLocale } from "@/lib/i18n/server";
import { getPublishedReleases } from "@/lib/updates/queries";
import { toNotice } from "@/lib/updates/types";

/** The newest published release, for the app's update prompt (lib/updates). Never cached: a new release must show up right away. */
export async function GET() {
  const [locale, [latest]] = await Promise.all([getLocale(), getPublishedReleases(1)]);
  return NextResponse.json({ release: latest ? toNotice(latest, locale) : null }, { headers: { "Cache-Control": "no-store" } });
}
