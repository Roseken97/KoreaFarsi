import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { hostShell } from "@/lib/host";

/** Web App Manifest — makes the site installable ("Add to Home Screen") as a standalone app. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  // The website host keeps exactly the manifest of the app installed here before the split (same id, start address,
  // standalone), so browsers updating those old installs keep them as apps: they start at /launch, which opens the new
  // app inside them (/continue). The website never offers its own install (the root layout's script swallows the
  // browser's install offer there, and every install button goes to the app host).
  if (hostShell((await headers()).get("host")) === "site") {
    return {
      id: "/",
      name: "KoreaFarsi — کوریافارسی",
      short_name: "KoreaFarsi",
      start_url: "/launch",
      scope: "/",
      display: "standalone",
      background_color: "#fff9f2",
      theme_color: "#ffffff",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    };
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
