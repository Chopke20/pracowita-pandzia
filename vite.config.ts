import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Na GitHub Pages projekt siedzi pod /<repo>/, nie pod domeną główną.
 * Lokalnie zostawiamy "/", żeby `npm run dev` działało bez podścieżki.
 */
const base =
  process.env.GITHUB_PAGES === 'true' ? '/pracowita-pandzia/' : '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'assets/pandzia/panda-idle.png',
        'assets/pandzia/panda-working.png',
        'assets/pandzia/panda-celebrating.png',
        'assets/pandzia/panda-wink.png',
        'assets/pandzia/panda-head.png',
        'assets/pandzia/apple-touch-icon.png',
      ],
      manifest: {
        name: 'Pracowita Pandzia',
        short_name: 'Pandzia',
        description:
          'Bambusowy stoper do nauki i ćwiczeń — czytanie, lekcje i więcej.',
        theme_color: '#CDCCC8',
        background_color: '#CDCCC8',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'pl',
        // Relatywne ścieżki + base Vite = poprawny URL na GitHub Pages
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'assets/pandzia/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'assets/pandzia/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'assets/pandzia/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
