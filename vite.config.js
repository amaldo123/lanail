import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two pages: the public site and the admin page.
// base './' makes every link relative, so the same build works at a domain root and in a subfolder (GitHub Pages).
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), admin: resolve(import.meta.dirname, 'admin.html') },
    },
  },
});
