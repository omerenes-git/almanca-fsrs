// Otomatik üretildi — Almanca FSRS PWA Service Worker
const CACHE_PREFIX = "almanca-pwa-";
const CACHE_NAME = CACHE_PREFIX + "5a075f52babb";
const SES_CACHE = "almanca-ses-v1";
const MEDYA_CACHE = "almanca-medya-v1";
const SES_PREFIXES = [
  "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/",
  "https://cdn.jsdelivr.net/npm/@diffusionstudio/",
  "https://huggingface.co/diffusionstudio/piper-voices/resolve/main/de/de_DE/",
];
const ASSETS = ["./", "./index.html", "./icerik.json", "./ses.js", "./animasyon.js", "./alt-konular.json", "./baglam.json", "./beceri-haritasi.json", "./beceri.js", "./planlayici.js", "./b2_performans.js", "./yz.js", "./sozluk.js", "./calisma.js", "./okuma.js", "./yazma.js", "./studyo.js", "./ilerleme.js", "./senkron.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./gunluk/akis.js", "./gunluk/aksam.webp", "./gunluk/berlin-aksam.webp", "./gunluk/berlin.webp", "./gunluk/caveat-OFL.txt", "./gunluk/caveat-latin.woff2", "./gunluk/ders.html", "./gunluk/dersler.js", "./gunluk/jost-OFL.txt", "./gunluk/jost-latin.woff2", "./gunluk/masa-gun.webp", "./gunluk/masa.webp", "./gunluk/newsreader-OFL.txt", "./gunluk/newsreader-latin.woff2", "./gunluk/oda.webp", "./gunluk/stil.css", "./gunluk/tramvay-aksam.webp", "./gunluk/tramvay.webp"];

async function medyaYaniti(req, url) {
  const tamIstek = new Request(url.origin + url.pathname);
  const rangeBaslik = req.headers.get("Range");
  const cache = await caches.open(MEDYA_CACHE);
  const cached = await cache.match(tamIstek);
  if (cached) {
    if (!rangeBaslik) return cached;
    const buf = await cached.arrayBuffer();
    const toplam = buf.byteLength;
    const m = /^bytes=(\d*)-(\d*)$/.exec(rangeBaslik.trim());
    if (!m || (!m[1] && !m[2]) || toplam === 0) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${toplam}` } });
    }
    let bas = m[1] ? Number(m[1]) : Math.max(0, toplam - Number(m[2]));
    let bit = m[1] && m[2] ? Math.min(Number(m[2]), toplam - 1) : (m[1] ? toplam - 1 : toplam - 1);
    if (bas > bit || bas >= toplam) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${toplam}` } });
    }
    const parca = buf.slice(bas, bit + 1);
    const basliklar = new Headers(cached.headers);
    basliklar.set("Content-Range", `bytes ${bas}-${bit}/${toplam}`);
    basliklar.set("Content-Length", String(parca.byteLength));
    basliklar.set("Accept-Ranges", "bytes");
    return new Response(parca, { status: 206, statusText: "Partial Content", headers: basliklar });
  }
  if (rangeBaslik) return fetch(req);
  const res = await fetch(req);
  if (res.status === 200) cache.put(tamIstek, res.clone());
  return res;
}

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
  if (url.pathname.includes("/medya/")) {
    event.respondWith(medyaYaniti(req, url));
    return;
  }

  if (req.mode === "navigate" && !url.pathname.endsWith("/gunluk/ders.html")) {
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
