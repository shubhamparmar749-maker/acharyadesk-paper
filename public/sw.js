const SHELL_CACHE = 'acharyadesk-paper-shell-v9.0';
// Scanner files (13 MB) are kept only after the teacher first uses the PDF scanner, and survive app updates
const OCR_CACHE = 'acharyadesk-paper-ocr-v1';
const SHELL_FILES = [
  './',
  './index.html',
  './calc.js',
  './manifest.json',
  './packs-manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './vendor/fonts.css',
  './vendor/ui-fonts.css',
  './vendor/fonts/anek-gu-400.woff2',
  './vendor/fonts/anek-gu-600.woff2',
  './vendor/fonts/anek-gu-700.woff2',
  './vendor/fonts/anek-la-400.woff2',
  './vendor/fonts/anek-la-600.woff2',
  './vendor/fonts/anek-la-700.woff2',
  './vendor/fonts/noto-la-400.woff2',
  './vendor/fonts/noto-la-600.woff2',
  './vendor/fonts/noto-la-700.woff2',
  './vendor/fonts/noto-gr-400.woff2',
  './vendor/fonts/noto-gr-600.woff2',
  './vendor/fonts/noto-gr-700.woff2',
  './vendor/fonts/noto-gu-400.woff2',
  './vendor/fonts/noto-gu-600.woff2',
  './vendor/fonts/noto-gu-700.woff2',
  './vendor/html-to-image.js',
  './vendor/html2canvas.min.js',
  './vendor/jspdf.umd.min.js',
  './vendor/THIRD_PARTY_NOTICES.txt'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache =>
      Promise.all(
        SHELL_FILES.map(url =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== SHELL_CACHE && k !== OCR_CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never force-cache packs in SW: packs are explicitly managed on-demand in IndexedDB
  if (url.pathname.includes('/packs/')) {
    event.respondWith(fetch(req));
    return;
  }

  // Immutable-like vendor assets & icons: cache-first so offline cold start is instant
  if (url.origin === self.location.origin && (url.pathname.includes('/vendor/') || url.pathname.includes('/icons/'))) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          const name = url.pathname.includes('/vendor/ocr/') ? OCR_CACHE : SHELL_CACHE;
          caches.open(name).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }))
    );
    return;
  }

  // Network-first for app shell & manifests so online updates ALWAYS apply immediately
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then(m => m || caches.match('./index.html')))
    );
    return;
  }
});
