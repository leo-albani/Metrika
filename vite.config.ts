import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { apiDevMiddleware } from './vite-plugins/apiDevMiddleware.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // GEMINI_API_KEY/GEMINI_MODEL non hanno prefisso VITE_ (non devono finire nel bundle client):
  // li carichiamo esplicitamente in process.env per gli handler in api/*.ts eseguiti in dev da apiDevMiddleware.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))

  return {
    plugins: [
      react(),
      apiDevMiddleware(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          name: 'Metrika',
          short_name: 'Metrika',
          description: 'Riscrivi testi fake English in testi con senso compiuto, mantenendo metrica e rime originali.',
          lang: 'it',
          display: 'standalone',
          start_url: '/',
          background_color: '#0B0E14',
          theme_color: '#0B0E14',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
          runtimeCaching: [
            {
              // dizionario CMU (~3.6MB): non precachato all'installazione, salvato offline al primo utilizzo
              urlPattern: /\/data\/cmudict\.json$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'cmudict-cache',
                expiration: { maxEntries: 1 },
              },
            },
          ],
        },
      }),
    ],
  }
})
