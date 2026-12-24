const CACHE_NAME = "dark-gpt-v3";
const FILES_TO_CACHE = [
  "/",
  "/index.html",
  "/settings/settings.html",
  "/settings/settings.css",
  "/settings/settings.js",
  "/settings/voices/voice.js",
  "/manifest.json",
  "/css/style.css",
  "/css/images.css",
  "/js/app.js",
  "/js/history.js",
  "/js/storage.js",
  "/js/images/image.js",
  "/settings/voices/voice.js",
  "/settings/theme.js",
  "/settings/settings.js"
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of FILES_TO_CACHE) {
        try { await cache.add(url); } catch {}
      }
    })
  );
  self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => { if (key !== CACHE_NAME) return caches.delete(key); }));
    })
  );
  self.clients.claim();
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cached = await caches.match("/Index.html") || await caches.match("/index.html") || await caches.match("/");
        return cached || new Response("You are offline. Check your internet.", { headers: { "Content-Type": "text/html" } });
      })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request).then((response) => {
        if (response && response.status === 200 && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => { cache.put(event.request, copy); });
        }
        return response;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
