import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => {
  const base = command === 'serve' ? '/' : '/dungeons-dragons-app/';

  return {
    base,
    plugins: [
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true
        },
        includeAssets: [
          'icons/icon.svg',
          'icons/*.png',
          'img/*.{png,jpg,jpeg,webp}',
          'icons/*.mp3'
        ],
        manifest: {
          name: 'D&D - Gestionale Personaggi',
          short_name: 'D&D Personaggi',
          description: 'Tablet-first D&D character manager',
          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'landscape',
          start_url: './#/',
          icons: [
            {
              src: './icons/pwa-icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: './icons/pwa-icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: './icons/pwa-icon-1024.png',
              sizes: '1024x1024',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: './icons/pwa-icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            },
            {
              src: './icons/pwa-icon-maskable-1024.png',
              sizes: '1024x1024',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        }
      })
    ]
  };
});
