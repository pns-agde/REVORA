const SW_VERSION = 'revora-v2';
// never cache the app shell: a stale shell is what breaks the app after
// an update (blank/blue screen) — only images and fonts are cached
const PRECACHE = [
  '/assets/images/revora-192.png',
  '/assets/images/revora-512.png',
  '/assets/images/favicon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SW_VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SW_VERSION).map((k) => caches.delete(k))))
      .then(() => self.skipWaiting ? self.skipWaiting() : undefined)
      .then(() => self.clients && self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // app shell and APIs: always go to the network, never serve a stale copy
  if (url.pathname === '/' || url.pathname.startsWith('/manifest')) return;

  // images: cache-first (they are versioned assets)
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
  }
});
