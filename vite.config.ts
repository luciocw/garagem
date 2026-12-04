import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/garagem/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Garagem — controle do carro',
        short_name: 'Garagem',
        description: 'Manutenção, contas e combustível do carro. Os dados ficam só no aparelho.',
        lang: 'pt-BR',
        start_url: '/garagem/',
        scope: '/garagem/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#EEF0EA',
        theme_color: '#1F4D35',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        navigateFallback: '/garagem/index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
  },
});
