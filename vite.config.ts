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
        name: 'Sintaks.dev Editor',
        short_name: 'Sintaks Editor',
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
          'assets/index-*.js',
          'assets/workbox-window*.js',
          'assets/MarkdownWysiwyg-*.js',
          'assets/HtmlWysiwyg-*.js',
          'assets/FormatBar-*.js',
          'assets/PreviewPane-*.js',
          'assets/preview-*.js',
          'assets/markdown-*.js',
          'assets/markdown-it-task-lists-*.js',
          'assets/highlight-*.js',
          'assets/diff-*.js',
          'assets/htmlDocument-*.js',
          'assets/htmlToMd-*.js',
          'assets/clipboard-*.js',
          'assets/math-*.js',
          'assets/katex-*.js',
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
