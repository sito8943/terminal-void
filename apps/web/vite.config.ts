import { defineConfig, runnerImport, searchForWorkspaceRoot } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { AppLook } from "@terminal-void/look";
import { chooseGame, DEFAULT_GAME, WEB_DIR } from "./game-choice/index.mjs";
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
    // A project's dist is outside this folder, where Vite doesn't empty by itself.
    build: { outDir: game.outDir, emptyOutDir: true },
    ...(game.external && {
      // Installed, this folder is inside node_modules: nothing is written here, and the game's files are outside it.
      cacheDir: game.cacheDir,
      server: { fs: { allow: [searchForWorkspaceRoot(game.dir), WEB_DIR] } },
    }),
    // One React, whoever asks for it.
    resolve: { alias: game.alias, dedupe: ["react", "react-dom"] },
    // The only page. Without this the dev server also scans the pages built for other games.
    // `include`: installed, the scan doesn't follow this app's own files to the packages they import.
    optimizeDeps: {
      entries: "index.html",
      ...(game.external && { include: ["react", "react/jsx-runtime", "react/jsx-dev-runtime", "react-dom", "react-dom/client", "sito-sound-provider"] }),
    },
    // Said here because an installed app has no tsconfig.json.
    esbuild: { jsx: "automatic" as const },
    plugins: [react(), tailwindcss(), gameLook(module.APP), restartOn(game.lookApp)],
  };
});
