// Otomatik üretildi — Almanca FSRS PWA Service Worker
const CACHE_PREFIX = "almanca-pwa-";
const CACHE_NAME = CACHE_PREFIX + "70fae55cbf54";
const SES_CACHE = "almanca-ses-v1";
const SES_PREFIXES = [
  "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/",
  "https://cdn.jsdelivr.net/npm/@diffusionstudio/",
  "https://huggingface.co/diffusionstudio/piper-voices/resolve/main/de/de_DE/",
];
const ASSETS = ["./", "./index.html", "./icerik.json", "./ses.js", "./sozluk.js", "./ilerleme.js", "./senkron.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (SES_PREFIXES.some((p) => req.url.startsWith(p))) {
    event.respondWith(
      caches.open(SES_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          });
        }),
      ),
    );
    return;
  }
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put("./index.html", copy));
          }
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./"))),
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    }),
  );
});
