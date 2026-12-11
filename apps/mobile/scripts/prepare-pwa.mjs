import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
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

// Asegura que manifest.json, sw.js e íconos estén en dist/
if (existsSync(pubDir)) {
  cpSync(pubDir, distDir, { recursive: true, force: true });
}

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

const swScript = `
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').catch(function () {});
      });
    }
  </script>`;

html = html.replace(/<title>.*?<\/title>/i, '<title>Baki — Aprende inglés en 5 minutos</title>');
if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHead}\n</head>`);
}
if (!html.includes("serviceWorker.register('/sw.js')")) {
  html = html.replace('</body>', `${swScript}\n</body>`);
}

writeFileSync(htmlPath, html, 'utf8');
console.log('[prepare-pwa] PWA lista en apps/mobile/dist (manifest, sw.js, apple-touch-icon 180px e íconos 192/512px).');
