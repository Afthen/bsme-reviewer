/* eslint-disable */
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./app.js",
  "./styles/base.css",
  "./styles/components.css",
  "./styles/problem.css",
  "./styles/mcq.css",
  "./styles/study.css",
  "./styles/curriculum.css",
  "./styles/modals.css",
  "./styles/classroom.css",
  "./styles/github.css",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./build-manifest.json"
];

let cacheNamePromise = null;

function getCacheName() {
  if (!cacheNamePromise) {
    cacheNamePromise = (async () => {
      try {
        const response = await fetch("./build-manifest.json", { cache: "no-store" });
        const data = await response.json();
        const seed = (data.entries || []).map((entry) => entry.outputHash || "").join("");
        let hash = 0;
        for (let i = 0; i < seed.length; i += 1) {
          hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
        }
        return "bsme-" + (hash >>> 0).toString(16);
      } catch (error) {
        return "bsme-dev";
      }
    })();
  }
  return cacheNamePromise;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cacheName = await getCacheName();
    const cache = await caches.open(cacheName);
    await cache.addAll(STATIC_ASSETS.map((url) => new Request(url, { cache: "reload" })));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const cacheName = await getCacheName();
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith("bsme-") && key !== cacheName)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  const isNavigation = request.mode === "navigate";
  const isAppEntry = url.pathname.endsWith("/app.js") || url.pathname === "app.js";

  if (isNavigation || isAppEntry) {
    event.respondWith((async () => {
      const cacheName = await getCacheName();
      const cache = await caches.open(cacheName);
      const cacheKey = isNavigation ? "./index.html" : "./app.js";
      const cached = await cache.match(cacheKey);
      try {
        const network = await fetch(request, { cache: "no-store" });
        if (network && network.ok) cache.put(cacheKey, network.clone());
        return network;
      } catch (error) {
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cacheName = await getCacheName();
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const network = await fetch(request);
      if (network && network.ok) cache.put(request, network.clone());
      return network;
    } catch (error) {
      if (cached) return cached;
      throw error;
    }
  })());
});