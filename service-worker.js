const CACHE_NAME = "maj-sales-tools-v21";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./konversi.html",
  "./omset.html",
  "./rute.html",
  "./po.html",
  "./monitor.html",
  "./tagihan.html",
  "./tombol-tagihan.png",
  "./rapat.js",
  "./catat.js",
  "./tim1.jpg", "./tim2.jpg", "./tim3.jpg", "./tim4.jpg", "./tim5.jpg",
  "./manifest.json",
  "./logo.png",
  "./kantor-office.jpg", "./ruang1.jpg", "./ruang2.jpg", "./ruang3.jpg", "./ruang4.jpg", "./ruang5.jpg",
  "./favicon.png",
  "./background.jpg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png"
];

// Install: pre-cache core files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      )
    )
  );
  self.clients.claim();
});

// Fetch: cache-first, fall back to network, then update cache
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Video tidak lewat cache, supaya tetap bisa diputar (terutama di iPhone)
  if (event.request.url.endsWith(".mp4")) return;

  // Ambil dari internet dulu supaya update langsung terpakai; cache hanya saat offline
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
