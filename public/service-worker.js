const CACHE_NAME = "dark-gpt-v4";
const FILES_TO_CACHE = [
  "/", "/index.html", "/manifest.json", "/css/style.css", "/css/images.css",
  "/js/app.js", "/js/history.js", "/js/storage.js", "/js/images/image.js",
  "/settings/settings.html", "/settings/settings.css", "/settings/settings.js",
  "/settings/theme.js", "/settings/voices/voice.js"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    for (const url of FILES_TO_CACHE) { try { await cache.add(url); } catch {} }
  }));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.map(key => key !== CACHE_NAME ? caches.delete(key) : Promise.resolve()))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).catch(async () => {
      const cached = await caches.match("/index.html") || await caches.match("/");
      return cached || new Response("Offline. Reconnect to use DARK GPT.", { status: 503, headers: { "Content-Type": "text/plain" } });
    }));
    return;
  }
  event.respondWith(fetch(event.request).then(response => {
    if (response && response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)); }
    return response;
  }).catch(() => caches.match(event.request)));
});
