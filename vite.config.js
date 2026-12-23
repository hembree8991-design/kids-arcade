import { defineConfig } from 'vite';

// The source is plain ESM and must stay runnable WITHOUT a build (the test
// suite serves it raw with any static server). Vite is the dev server and
// the production bundler. Relative base: the Pages site lives under a
// subpath (/<repo>/), so built asset URLs must be relative, not root-absolute.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
  },
});
