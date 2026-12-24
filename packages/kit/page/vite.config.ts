import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

// Built once and packed, so a maker installs none of what the page is made with.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  // `@/` is `src`.
  resolve: { alias: [{ find: /^@\//, replacement: `${resolve(import.meta.dirname, "src")}/` }] },
  // It is served from the same computer: its size is no wait.
  build: { outDir: "../dist/page", emptyOutDir: true, chunkSizeWarningLimit: 1000 },
});
