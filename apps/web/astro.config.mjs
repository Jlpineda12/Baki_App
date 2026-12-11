import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';

/**
 * Baki web: portada estática (Astro) + juego como isla React.
 * Reutiliza el paquete compartido y la API; en desarrollo /api va al servidor local (puerto 4000).
 */
export default defineConfig({
  server: { host: true, port: 5180 },
  integrations: [
    react(),
    AstroPWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Baki',
        short_name: 'Baki',
        description: 'Aprende inglés en 5 minutos al día con tu compañero Baki.',
        lang: 'es',
        theme_color: '#6D4AFF',
        background_color: '#FAF9F6',
        display: 'standalone',
        start_url: '/jugar/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      generateSW: {
        globPatterns: ['**/*.{js,css,html,svg,riv,wasm,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/jugar',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts' },
          },
        ],
      },
    }),
  ],
  vite: {
    server: { proxy: { '/api': 'http://localhost:4000' } },
  },
});
