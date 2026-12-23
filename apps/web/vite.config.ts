import { defineConfig, runnerImport } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { AppLook } from "@terminal-void/look";
import { chooseGame, DEFAULT_GAME } from "./game-choice/index.mjs";
import { gameLook, restartOn } from "./pwa";

export default defineConfig(async ({ mode }) => {
  // The tests are about the app with the default game, whatever GAME says.
  const game = chooseGame(mode === "test" ? DEFAULT_GAME : undefined);
  // Only the part of the look without pictures: the page is made from it before the app exists.
  const { module } = await runnerImport<{ APP: AppLook }>(game.lookApp);

  return {
    // Relative paths: the build works from any address, also inside a folder (GitHub Pages).
    base: "./",
    // The game's font and icons.
    publicDir: game.publicDir,
    build: { outDir: game.outDir },
    resolve: { alias: game.alias },
    // The only page. Without this the dev server also scans the pages built for other games.
    optimizeDeps: { entries: "index.html" },
    plugins: [react(), tailwindcss(), gameLook(module.APP), restartOn(game.lookApp)],
  };
});
