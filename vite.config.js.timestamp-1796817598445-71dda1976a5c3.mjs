// vite.config.js
import { defineConfig } from "file:///C:/workdir_extra/app_ded/dungeon-dragon-app/node_modules/.pnpm/vite@5.4.21_terser@5.49.0/node_modules/vite/dist/node/index.js";
import { VitePWA } from "file:///C:/workdir_extra/app_ded/dungeon-dragon-app/node_modules/.pnpm/vite-plugin-pwa@0.20.5_vite_d7fdbdb9c88cc0732092a936d0dab8b5/node_modules/vite-plugin-pwa/dist/index.js";
var vite_config_default = defineConfig(({ command }) => {
  const base = command === "serve" ? "/" : "/dungeons-dragons-app/";
  return {
    base,
    plugins: [
      VitePWA({
        registerType: "autoUpdate",
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true
        },
        includeAssets: [
          "icons/icon.svg",
          "icons/*.png",
          "img/*.{png,jpg,jpeg,webp}",
          "icons/*.mp3"
        ],
        manifest: {
          name: "D&D - Gestionale Personaggi",
          short_name: "D&D Personaggi",
          description: "Tablet-first D&D character manager",
          theme_color: "#6f4e37",
          background_color: "#f6f1e7",
          display: "standalone",
          start_url: "./#/",
          icons: [
            {
              src: "./icons/logo_dd.png",
              sizes: "500x500",
              type: "image/png",
              purpose: "any maskable"
            }
          ]
        }
      })
    ]
  };
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcuanMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJDOlxcXFx3b3JrZGlyX2V4dHJhXFxcXGFwcF9kZWRcXFxcZHVuZ2Vvbi1kcmFnb24tYXBwXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJDOlxcXFx3b3JrZGlyX2V4dHJhXFxcXGFwcF9kZWRcXFxcZHVuZ2Vvbi1kcmFnb24tYXBwXFxcXHZpdGUuY29uZmlnLmpzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9DOi93b3JrZGlyX2V4dHJhL2FwcF9kZWQvZHVuZ2Vvbi1kcmFnb24tYXBwL3ZpdGUuY29uZmlnLmpzXCI7aW1wb3J0IHsgZGVmaW5lQ29uZmlnIH0gZnJvbSAndml0ZSc7XHJcbmltcG9ydCB7IFZpdGVQV0EgfSBmcm9tICd2aXRlLXBsdWdpbi1wd2EnO1xyXG5cclxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKCh7IGNvbW1hbmQgfSkgPT4ge1xyXG4gIGNvbnN0IGJhc2UgPSBjb21tYW5kID09PSAnc2VydmUnID8gJy8nIDogJy9kdW5nZW9ucy1kcmFnb25zLWFwcC8nO1xyXG5cclxuICByZXR1cm4ge1xyXG4gICAgYmFzZSxcclxuICAgIHBsdWdpbnM6IFtcclxuICAgICAgVml0ZVBXQSh7XHJcbiAgICAgICAgcmVnaXN0ZXJUeXBlOiAnYXV0b1VwZGF0ZScsXHJcbiAgICAgICAgd29ya2JveDoge1xyXG4gICAgICAgICAgY2xlYW51cE91dGRhdGVkQ2FjaGVzOiB0cnVlLFxyXG4gICAgICAgICAgY2xpZW50c0NsYWltOiB0cnVlLFxyXG4gICAgICAgICAgc2tpcFdhaXRpbmc6IHRydWVcclxuICAgICAgICB9LFxyXG4gICAgICAgIGluY2x1ZGVBc3NldHM6IFtcclxuICAgICAgICAgICdpY29ucy9pY29uLnN2ZycsXHJcbiAgICAgICAgICAnaWNvbnMvKi5wbmcnLFxyXG4gICAgICAgICAgJ2ltZy8qLntwbmcsanBnLGpwZWcsd2VicH0nLFxyXG4gICAgICAgICAgJ2ljb25zLyoubXAzJ1xyXG4gICAgICAgIF0sXHJcbiAgICAgICAgbWFuaWZlc3Q6IHtcclxuICAgICAgICAgIG5hbWU6ICdEJkQgLSBHZXN0aW9uYWxlIFBlcnNvbmFnZ2knLFxyXG4gICAgICAgICAgc2hvcnRfbmFtZTogJ0QmRCBQZXJzb25hZ2dpJyxcclxuICAgICAgICAgIGRlc2NyaXB0aW9uOiAnVGFibGV0LWZpcnN0IEQmRCBjaGFyYWN0ZXIgbWFuYWdlcicsXHJcbiAgICAgICAgICB0aGVtZV9jb2xvcjogJyM2ZjRlMzcnLFxyXG4gICAgICAgICAgYmFja2dyb3VuZF9jb2xvcjogJyNmNmYxZTcnLFxyXG4gICAgICAgICAgZGlzcGxheTogJ3N0YW5kYWxvbmUnLFxyXG4gICAgICAgICAgc3RhcnRfdXJsOiAnLi8jLycsXHJcbiAgICAgICAgICBpY29uczogW1xyXG4gICAgICAgICAgICB7XHJcbiAgICAgICAgICAgICAgc3JjOiAnLi9pY29ucy9sb2dvX2RkLnBuZycsXHJcbiAgICAgICAgICAgICAgc2l6ZXM6ICc1MDB4NTAwJyxcclxuICAgICAgICAgICAgICB0eXBlOiAnaW1hZ2UvcG5nJyxcclxuICAgICAgICAgICAgICBwdXJwb3NlOiAnYW55IG1hc2thYmxlJ1xyXG4gICAgICAgICAgICB9XHJcbiAgICAgICAgICBdXHJcbiAgICAgICAgfVxyXG4gICAgICB9KVxyXG4gICAgXVxyXG4gIH07XHJcbn0pO1xyXG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQTJULFNBQVMsb0JBQW9CO0FBQ3hWLFNBQVMsZUFBZTtBQUV4QixJQUFPLHNCQUFRLGFBQWEsQ0FBQyxFQUFFLFFBQVEsTUFBTTtBQUMzQyxRQUFNLE9BQU8sWUFBWSxVQUFVLE1BQU07QUFFekMsU0FBTztBQUFBLElBQ0w7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLFFBQVE7QUFBQSxRQUNOLGNBQWM7QUFBQSxRQUNkLFNBQVM7QUFBQSxVQUNQLHVCQUF1QjtBQUFBLFVBQ3ZCLGNBQWM7QUFBQSxVQUNkLGFBQWE7QUFBQSxRQUNmO0FBQUEsUUFDQSxlQUFlO0FBQUEsVUFDYjtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxRQUNBLFVBQVU7QUFBQSxVQUNSLE1BQU07QUFBQSxVQUNOLFlBQVk7QUFBQSxVQUNaLGFBQWE7QUFBQSxVQUNiLGFBQWE7QUFBQSxVQUNiLGtCQUFrQjtBQUFBLFVBQ2xCLFNBQVM7QUFBQSxVQUNULFdBQVc7QUFBQSxVQUNYLE9BQU87QUFBQSxZQUNMO0FBQUEsY0FDRSxLQUFLO0FBQUEsY0FDTCxPQUFPO0FBQUEsY0FDUCxNQUFNO0FBQUEsY0FDTixTQUFTO0FBQUEsWUFDWDtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0Y7QUFDRixDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
