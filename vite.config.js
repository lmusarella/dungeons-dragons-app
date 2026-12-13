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
          theme_color: '#5b402a',
          background_color: '#e8e2d8',
          display: 'fullscreen',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'landscape',
          start_url: './#/',
          icons: [
            {
              src: './icons/logo_dd.png',
              sizes: '500x500',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ]
        }
      })
    ]
  };
});
