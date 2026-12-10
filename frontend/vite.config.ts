import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // A stable, explicit dep cache directory keeps local builds predictable.
  cacheDir: 'node_modules/.vite-folio',
  // The editor chunk is lazy-loaded; pre-bundle its deps so the first visit
  // does not hit Vite's "outdated optimize dep" reload cycle.
  optimizeDeps: {
    include: [
      '@hocuspocus/provider',
      '@tiptap/react',
      '@tiptap/starter-kit',
      '@tiptap/pm/model',
      'fabric',
      'y-indexeddb',
      'y-prosemirror',
      'y-protocols/awareness',
      'yjs',
      'react-pageflip',
    ],
  },
  server: {
    // "localhost" is an authorised Firebase domain by default; a raw IP is not.
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          editor: ['@tiptap/react', '@tiptap/starter-kit', 'fabric'],
          collab: ['yjs', '@hocuspocus/provider', 'y-indexeddb'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/storage'],
        },
      },
    },
  },
});
