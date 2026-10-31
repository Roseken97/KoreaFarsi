import type { MetadataRoute } from "next";

/**
 * Web App Manifest of the app. On a split deployment the website host gets 404 for this file (src/proxy.ts), so only
 * the app can be installed; the website never has a manifest of its own.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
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
