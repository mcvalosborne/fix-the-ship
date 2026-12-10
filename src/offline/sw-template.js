// Fix the Ship offline worker. The build fills in VERSION and FILES.
// On first visit it saves every file of the game on the device. After that the
// game loads from the device, with or without a connection. It never sends data.
const VERSION = "__VERSION__";
const FILES = __FILES__;
const CACHE = `fix-the-ship-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("fix-the-ship-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
      // A page address like /teacher/ falls back to its saved index.html.
      if (req.mode === "navigate") {
        const page = url.pathname.endsWith("/") ? `${url.pathname}index.html` : `${url.pathname}/index.html`;
        const saved = await cache.match(page, { ignoreVary: true });
        if (saved) return saved;
      }
      return fetch(req);
    }),
  );
});
