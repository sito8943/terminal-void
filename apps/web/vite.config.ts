import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Relative paths: the build works from any address, also inside a folder (GitHub Pages).
  base: "./",
  plugins: [react(), tailwindcss()],
});
