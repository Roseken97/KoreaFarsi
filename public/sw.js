// KoreaFarsi service worker — intentionally minimal (Phase 1).
// Goal: installability + a friendly offline screen. It does NOT cache pages or
// API responses, so users never see stale prices, carts or chat answers.
// Bump VERSION to force clients onto a new worker.
const VERSION = "kf-v2";
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/brand/logo-512.png", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const upgraded = keys.some((key) => key.startsWith("kf-v") && key !== VERSION);
    await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
    await self.clients.claim();
    if (upgraded) {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      await Promise.all(windows.map((client) => client.navigate(client.url).catch(() => {})));
    }
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Only page navigations get the offline fallback; everything else goes straight to the network.
  if (request.mode !== "navigate") return;
  event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
});
