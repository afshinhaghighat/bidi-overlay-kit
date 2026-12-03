import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));

// The demo imports the library from source, so it always reflects the working tree.
export default defineConfig({
  root: here,
  base: process.env.DEMO_BASE ?? '/bidi-overlay-kit/',
  plugins: [react()],
  resolve: {
    alias: {
      'bidi-overlay-kit/styles.css': resolve(here, '../src/styles.css'),
      'bidi-overlay-kit': resolve(here, '../src/index.ts'),
    },
  },
  build: {
    outDir: resolve(here, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(here, 'index.html'),
        fixtures: resolve(here, 'fixtures.html'),
      },
    },
  },
});
