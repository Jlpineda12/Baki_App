import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const pubDir = join(root, 'public');
const distDir = join(root, 'dist');
const htmlPath = join(distDir, 'index.html');

if (!existsSync(htmlPath)) {
  console.error('[prepare-pwa] No se encontró dist/index.html. Ejecuta primero `expo export --platform web`.');
  process.exit(1);
}

// Asegura que manifest.json, sw.js, rive/*.riv e íconos estén en dist/
if (existsSync(pubDir)) {
  cpSync(pubDir, distDir, { recursive: true, force: true });
}

// Autohospeda rive.wasm desde node_modules para que las animaciones Rive carguen al instante sin CDN externo
const wasmCandidates = [
  join(root, '../../node_modules/@rive-app/canvas/rive.wasm'),
  join(root, 'node_modules/@rive-app/canvas/rive.wasm'),
];
const wasmSrc = wasmCandidates.find((p) => existsSync(p));
if (wasmSrc) {
  const riveDistDir = join(distDir, 'rive');
  mkdirSync(riveDistDir, { recursive: true });
  cpSync(wasmSrc, join(riveDistDir, 'rive.wasm'), { force: true });
}

// Estampa un ID único por compilación en sw.js y version.json para actualización automática en todos los celulares.
const buildId = `baki-${Date.now().toString(36)}`;
const swDistPath = join(distDir, 'sw.js');
if (existsSync(swDistPath)) {
  const swSrc = readFileSync(swDistPath, 'utf8').replace(/__BAKI_BUILD_ID__/g, buildId);
  writeFileSync(swDistPath, swSrc, 'utf8');
}
writeFileSync(
  join(distDir, 'version.json'),
  JSON.stringify({ buildId, builtAt: new Date().toISOString() }),
  'utf8',
);

let html = readFileSync(htmlPath, 'utf8');

const pwaHead = `
  <meta name="robots" content="noindex, nofollow" />
  <meta name="theme-color" content="#6D4AFF" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="Baki" />
  <link rel="manifest" href="/manifest.json" />
  <link rel="icon" type="image/png" href="/icons/favicon.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/icons/icon-180.png" />`;

// Auto-actualización silenciosa para iPhone PWA, Android PWA y navegadores:
// revisa /version.json y sw.js al abrir, volver del fondo o cada 15 min y recarga una sola vez si hay nueva versión.
const swScript = `
  <script>
    (function () {
      var CURRENT_BUILD = ${JSON.stringify(buildId)};
      var lastCheck = 0;
      var reloading = false;

      function safeReload(nextBuild) {
        if (reloading) return;
        try {
          if (sessionStorage.getItem('baki_reloaded_build') === nextBuild) return;
          sessionStorage.setItem('baki_reloaded_build', nextBuild);
        } catch (e) {}
        reloading = true;
        window.location.reload();
      }

      function checkVersion() {
        var now = Date.now();
        if (now - lastCheck < 45000) return;
        lastCheck = now;
        fetch('/version.json?t=' + now, { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (data) {
            if (data && data.buildId && data.buildId !== CURRENT_BUILD) {
              safeReload(data.buildId);
            }
          })
          .catch(function () {});
      }

      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
            .then(function (reg) {
              reg.update().catch(function () {});
              document.addEventListener('visibilitychange', function () {
                if (document.visibilityState === 'visible') {
                  reg.update().catch(function () {});
                  checkVersion();
                }
              });
              window.addEventListener('pageshow', function (ev) {
                if (ev.persisted) {
                  reg.update().catch(function () {});
                  checkVersion();
                }
              });
              setInterval(function () {
                if (document.visibilityState === 'visible') {
                  reg.update().catch(function () {});
                  checkVersion();
                }
              }, 15 * 60 * 1000);
            })
            .catch(function () {});
        });

        var hadController = Boolean(navigator.serviceWorker.controller);
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (hadController) safeReload('sw-' + Date.now());
          hadController = true;
        });
      }

      window.addEventListener('focus', checkVersion);
      setTimeout(checkVersion, 5000);
    })();
  </script>`;

html = html.replace(/<title>.*?<\/title>/i, '<title>Baki — Aprende inglés en 5 minutos</title>');
if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHead}\n</head>`);
}
if (!html.includes('CURRENT_BUILD')) {
  html = html.replace('</body>', `${swScript}\n</body>`);
}

writeFileSync(htmlPath, html, 'utf8');
console.log(`[prepare-pwa] PWA lista (${buildId}) con auto-actualización en apps/mobile/dist.`);
