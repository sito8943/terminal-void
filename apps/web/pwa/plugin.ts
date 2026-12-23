import type { AppLook } from "@terminal-void/look";
import type { Plugin } from "vite";
import { writeServiceWorker } from "./build.mjs";
import { MANIFEST_FILE } from "./constants";
import { cachePrefix, fillHtml, manifestText } from "./utils";

/** The page and the manifest of the game, in dev and in the build. */
function gamePage(app: AppLook): Plugin {
  return {
    name: "game-page",
    // After Vite's own work, so it leaves the style and the addresses as they are.
    transformIndexHtml: { order: "post", handler: (html) => fillHtml(html, app) },
    configureServer(server) {
      server.middlewares.use(`/${MANIFEST_FILE}`, (_request, response) => {
        response.setHeader("Content-Type", "application/manifest+json");
        response.end(manifestText(app));
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: MANIFEST_FILE, source: manifestText(app) });
    },
  };
}

/** Offline play: after every file is written, lists them in dist/sw.js. */
function serviceWorker(app: AppLook): Plugin {
  let root = "";
  let outDir = "";
  return {
    name: "game-service-worker",
    apply: "build",
    configResolved(config) {
      root = config.root;
      outDir = config.build.outDir;
    },
    writeBundle: {
      order: "post",
      sequential: true,
      handler: () => writeServiceWorker(root, outDir, cachePrefix(app.id)),
    },
  };
}

export const gameLook = (app: AppLook): Plugin[] => [gamePage(app), serviceWorker(app)];

/** The page is made from this file, outside what the app imports: the dev server starts again when it changes. */
export const restartOn = (file: string): Plugin => ({
  name: "game-restart",
  configureServer(server) {
    server.watcher.add(file);
    server.watcher.on("change", (changed) => {
      if (changed === file) void server.restart();
    });
  },
});
