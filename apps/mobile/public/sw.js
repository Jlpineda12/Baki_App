// Service Worker de Baki PWA con actualización automática en iPhone, Android y escritorio:
// - Cada despliegue estampa un BUILD_ID único en CACHE para invalidar versiones viejas al instante.
// - Nunca cachea `/api/*` ni `/version.json` ni `sw.js`.
// - Guarda un respaldo del shell de Baki para mostrar la app (y no una pantalla 502/503 de Render)
//   si el servidor está despertando tras inactividad.
const CACHE = 'baki-pwa-__BAKI_BUILD_ID__';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.json', '/icons/icon-192.png'])).catch(() => undefined),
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

  // Navegación HTML siempre fresh desde la red; si el servidor responde 5xx o está despertando,
  // sirve el respaldo en caché de Baki para evitar la página de error del proveedor.
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-store' }))
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy)).catch(() => undefined);
            return res;
          }
          return caches.match('/').then((cached) => cached || res);
        })
        .catch(() => caches.match('/').then((cached) => cached || caches.match(request))),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((res) => {
        if (
          res.ok &&
          url.origin === self.location.origin &&
          (url.pathname.startsWith('/_expo/') || url.pathname.startsWith('/rive/'))
        ) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(() => caches.match(request)),
  );
});
