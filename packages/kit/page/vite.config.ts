import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Built once and packed, so a maker installs none of what the page is made with.
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  plugins: [react()],
  build: { outDir: "../dist/page", emptyOutDir: true },
});
