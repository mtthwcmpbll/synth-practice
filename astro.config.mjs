import { defineConfig } from 'astro/config';

export default defineConfig({
  // Everything is static; there is no server runtime.
  output: 'static',
  build: {
    // Predictable paths so scripts/render-pdf.mjs can serve dist/ directly.
    format: 'directory',
    inlineStylesheets: 'always',
  },
  devToolbar: { enabled: false },
});
