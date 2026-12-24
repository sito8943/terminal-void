import { defineConfig, searchForWorkspaceRoot } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { AppLook } from "@terminal-void/look";
import { chooseGame, DEFAULT_GAME, gameFiles, readLook, WEB_DIR } from "./game-choice/index.mjs";
import { gameLook, restartOn } from "./pwa";

export default defineConfig(({ mode }) => {
  // The tests are about the app with the default game, whatever GAME says.
  const game = chooseGame(mode === "test" ? DEFAULT_GAME : undefined);
  // The page is made from it before the app exists.
  const app = readLook(game.dir) as AppLook;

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
    // `@/` is `src`. One React, whoever asks for it.
    resolve: { alias: [{ find: /^@\//, replacement: `${WEB_DIR}/src/` }], dedupe: ["react", "react-dom"] },
    // The only page. Without this the dev server also scans the pages built for other games.
    // Installed, the scan doesn't follow this app's own files to the packages they import: they are listed in `include`.
    // `noDiscovery`: there `@/` points into node_modules, and a scan would bundle the app itself (and miss `#game`).
    optimizeDeps: {
      entries: "index.html",
      ...(game.external && { noDiscovery: true, include: ["react", "react/jsx-runtime", "react/jsx-dev-runtime", "react-dom", "react-dom/client", "sito-sound-provider"] }),
    },
    // Said here because an installed app has no tsconfig.json.
    esbuild: { jsx: "automatic" as const },
    plugins: [gameFiles(game), react(), tailwindcss(), gameLook(app), restartOn(game.lookFile)],
  };
});
