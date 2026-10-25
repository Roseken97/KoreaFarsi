import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { hostShell } from "@/lib/host";

/** Web App Manifest — makes the site installable ("Add to Home Screen") as a standalone app. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  // The website host must not be installable: the app is installed from the app host (lib/host.ts), so the install
  // prompt and "Add to Home Screen" only ever install the app's own origin.
  if (hostShell((await headers()).get("host")) === "site") {
    // Same id and start address as the app installed here before the split, so a browser updating such an install keeps
    // opening /launch, which now shows the "the app has moved" page; display "browser" keeps new installs away.
    return { id: "/", name: "KoreaFarsi — کوریافارسی", short_name: "KoreaFarsi", display: "browser", start_url: "/launch", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] };
  }
  return {
    id: "/",
    name: "KoreaFarsi — کوریافارسی",
    short_name: "KoreaFarsi",
    description: "A Bridge to a Brighter You — learn Korean with a path designed for Persian speakers.",
    // "/" is now the public marketing site, not the app — installed-app launches
    // should land on the branded splash (→ onboarding/home), not the landing page.
    start_url: "/launch",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    // Matches the top of the splash film's gradient, so the phone's own launch screen hands off without a flash.
    background_color: "#fff9f2",
    theme_color: "#ffffff",
    lang: "fa",
    dir: "auto",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
