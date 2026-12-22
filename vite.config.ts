import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    preact(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Markdown.ai.id by Sintaks.dev',
        short_name: 'Markdown.ai.id',
        description:
          'Lightweight, offline-first Markdown and HTML editor for AI-generated output.',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f5f8fc',
        theme_color: '#0062e1',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        file_handlers: [
          {
            action: '/',
            accept: {
              'text/markdown': ['.md', '.markdown'],
              'text/html': ['.html', '.htm'],
            },
          },
        ],
        share_target: {
          action: '/?share=1',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
      },
      workbox: {
        // Precache the app shell plus the chunks needed for offline editing.
        // Mermaid and its layout engines are several megabytes and are cached on
        // first use by the runtime route below instead of at install time.
        globPatterns: [
          'index.html',
          'manifest.webmanifest',
          'robots.txt',
          'icons/**',
          'assets/*.css',
          'assets/*.woff2',
          'assets/*.js',
        ],
        // Keep the multi-megabyte Mermaid vendor graph out of the install
        // precache; it is cached on first use by the runtime route instead.
        // Everything else must be precached: an import chain is only as
        // offline-proof as its least-cached chunk.
        globIgnores: [
          '**/mermaid.core-*.js',
          '**/mermaid-parser.core-*.js',
          '**/elk-*.js',
          '**/cytoscape*.js',
          '**/dagre-*.js',
          '**/d3-scale-*.js',
          '**/graphlib-*.js',
          '**/cose-bilkent-*.js',
          '**/render-*.js',
          '**/sizeCapture-*.js',
          '**/chunk-*.js',
          '**/grid-*.js',
          '**/swimlanes-*.js',
          '**/*Diagram-*.js',
          '**/diagram-*.js',
          '**/*-definition-*.js',
        ],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/assets\/.*\.(?:js|css)$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'editor-lazy-assets',
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2022',
    manifest: true,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 700,
  },
  server: { port: 5173, strictPort: false },
});
