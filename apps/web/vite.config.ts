import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// By path: the config reads only the part without pictures, and Vite bundles it here.
import { APP } from "../../games/terminal-void/src/look/app";
import { gameLook } from "./pwa";

export default defineConfig({
  // Relative paths: the build works from any address, also inside a folder (GitHub Pages).
  base: "./",
  // The game's font and icons.
  publicDir: "../../games/terminal-void/public",
  plugins: [react(), tailwindcss(), gameLook(APP)],
});
