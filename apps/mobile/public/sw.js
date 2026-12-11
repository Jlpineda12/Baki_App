// Service Worker de Baki PWA con actualización automática en iPhone, Android y escritorio:
// - Cada despliegue estampa un BUILD_ID único en CACHE para invalidar versiones viejas al instante.
// - Nunca cachea `/api/*` ni `/version.json` ni `index.html` (siempre pide la versión más reciente a red).
const CACHE = 'baki-pwa-__BAKI_BUILD_ID__';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(['/manifest.json', '/icons/icon-192.png'])).catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/') || url.pathname === '/version.json' || url.pathname === '/sw.js') return;

  // Navegación HTML siempre fresh desde la red para que iOS/Android reciban despliegues nuevos al abrir la app.
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-store' })).catch(() => caches.match(request)),
    );
    return;
  }

  event.respondWith(
    fetch(request).catch(() => caches.match(request)),
  );
});
