// Service Worker minimalista de Baki PWA:
// - Permite instalar Baki como app nativa en iPhone y Android sin vencimiento.
// - Nunca cachea llamadas `/api/*` (IA, voz y validación del colegio siempre van en vivo).
const CACHE = 'baki-pwa-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/manifest.json', '/icons/icon-192.png'])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(request).catch(() => caches.match(request)),
  );
});
