import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

/** The studio's page, the same one `terminal-void studio` serves. */
const PAGE_SRC = resolve(import.meta.dirname, "../../packages/kit/page/src");

// The desktop studio: the kit's page in a Tauri window. `@/` is the page's `src`, as in the page itself; this app's own files import
// each other with `./`.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  resolve: { alias: [{ find: /^@\//, replacement: `${PAGE_SRC}/` }], dedupe: ["react", "react-dom"] },
  // Tauri waits on this port (src-tauri/tauri.conf.json).
  server: { port: 4410, strictPort: true },
  clearScreen: false,
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 1500 },
});
