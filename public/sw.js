/* Musafir-Go service worker
 *
 * Strategy:
 *  - App shell + static assets: cache-first (so the app loads with poor signal).
 *  - Navigations: network-first, falling back to /offline.html.
 *  - API requests: never cached here. The app stores its own "today pack" in
 *    localStorage, and private API data should not sit in the HTTP cache.
 */
const VERSION = "musafir-v3";
const STATIC_CACHE = `musafir-static-${VERSION}`;
const PAGE_CACHE = `musafir-pages-${VERSION}`;
// Stable across app deploys so a downloaded region is not wiped by an update.
const MAP_CACHE = "musafir-map-tiles-v1";
// Visited pages, so a reload while offline can reopen the trip shell.
const NAV_CACHE = "musafir-navigation-v1";

// Bump VERSION whenever the precache list or offline shell changes so existing
// installs pick up the new files.

const PRECACHE = [
  "/offline.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/logo.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGE_CACHE);
      await Promise.allSettled(
        PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key !== STATIC_CACHE &&
              key !== PAGE_CACHE &&
              key !== MAP_CACHE &&
              // Keep visited pages across app deploys so an offline reload still
              // opens the last trip shell. Logout clears this cache explicitly.
              key !== NAV_CACHE,
          )
          .map((key) => caches.delete(key)),
      );
      // Remove any older private pages from the navigation cache while
      // keeping the offline-capable trip shells.
      const nav = await caches.open(NAV_CACHE);
      const oldEntries = (await nav.keys()).filter(
        (request) =>
          !isCacheableNavigation(new URL(request.url).pathname),
      );
      await Promise.all(oldEntries.map((request) => nav.delete(request)));

      await self.clients.claim();
    })(),
  );
});

async function mapCacheFirst(request) {
  const cache = await caches.open(MAP_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && (response.ok || response.type === "opaque")) {
    cache.put(request, response.clone()).catch(() => undefined);
  }
  return response;
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone()).catch(() => undefined);
  }
  return response;
}

// Only the surfaces that are useful with no signal are kept. Profile, admin,
// notifications, feed and the traveler directory stay network-only so private
// HTML does not accumulate in the browser cache.
function isCacheableNavigation(pathname) {
  return (
    pathname === "/" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/trips")
  );
}

async function trimNavigationCache(cache, limit) {
  const keys = await cache.keys();
  if (keys.length <= limit) return;
  await Promise.all(
    keys.slice(0, keys.length - limit).map((key) => cache.delete(key)),
  );
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (
      response &&
      response.ok &&
      response.type === "basic" &&
      isCacheableNavigation(new URL(request.url).pathname)
    ) {
      const cache = await caches.open(NAV_CACHE);
      cache.put(request, response.clone()).catch(() => undefined);
      trimNavigationCache(cache, 12).catch(() => undefined);
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;

    const offline = await caches.match("/offline.html");
    if (offline) return offline;

    return new Response(
      "<!doctype html><meta charset='utf-8'><title>Offline</title>" +
        "<body style='font-family:system-ui;padding:2rem;text-align:center'>" +
        "<h1>You are offline</h1><p>Reconnect to open Musafir-Go.</p></body>",
      { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 },
    );
  }
}

async function networkFirstOfflinePage(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(PAGE_CACHE);
      cache.put("/offline.html", response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    const cached =
      (await caches.match(request)) || (await caches.match("/offline.html"));
    if (cached) return cached;

    return new Response(
      "<!doctype html><meta charset='utf-8'><title>Offline</title>" +
        "<body style='font-family:system-ui;padding:2rem;text-align:center'>" +
        "<h1>You are offline</h1><p>Reconnect to open Musafir-Go.</p></body>",
      { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 },
    );
  }
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "clear-navigation-cache") {
    event.waitUntil(caches.delete(NAV_CACHE));
  }
  if (event.data?.type === "clear-map-cache") {
    event.waitUntil(caches.delete(MAP_CACHE));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Map style, sprites, glyphs and vector tiles. Cached by the offline-map
  // downloader and served cache-first so a saved region works without signal.
  if (url.hostname === "tiles.openfreemap.org") {
    event.respondWith(mapCacheFirst(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Private API data is handled by the app's offline pack, not the HTTP cache.
  if (url.pathname.startsWith("/api/")) return;

  // The saved-plan page is updated with deploys, so prefer the network when
  // online and fall back to the precached copy when offline.
  if (url.pathname === "/offline.html") {
    event.respondWith(networkFirstOfflinePage(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/maplibre-gl-worker.mjs" ||
    ["style", "script", "image", "font"].includes(request.destination);

  if (isStatic) {
    event.respondWith(cacheFirst(request));
  }
});
