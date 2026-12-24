// The web app's dev server, build and Vite server for scripts, for the game `GAME_DIR` or `GAME` says.
import { resolve } from "node:path";
import { build, createServer, preview, type InlineConfig } from "vite";
import { gameFiles, WEB_DIR, type GameChoice } from "../game-choice/index";
import type { ServerOptions } from "./types";

export { WEB_DIR };

// `runner`: the app may be installed in node_modules, where Vite shouldn't write a bundled config.
const config = (): InlineConfig => ({ root: WEB_DIR, configFile: resolve(WEB_DIR, "vite.config.ts"), configLoader: "runner" });

/** A `port` that was asked for is that one or nothing, unless `strictPort` says otherwise. */
export async function startDevServer({ port, host, open, strictPort = port !== undefined }: ServerOptions = {}) {
  const server = await createServer({ ...config(), server: { port, host, open, strictPort } });
  await server.listen();
  return server;
}

export const buildGame = () => build(config());

/** Serves what `build` wrote. */
export const previewGame = ({ port, host }: ServerOptions = {}) => preview({ ...config(), preview: { port, host, strictPort: port !== undefined } });

/** A server that only loads TypeScript into Node: no port, no watching. */
export const loaderServer = (game?: GameChoice, options?: InlineConfig) =>
  createServer({
    root: WEB_DIR,
    configFile: false,
    logLevel: "error",
    appType: "custom",
    cacheDir: game?.cacheDir,
    plugins: game ? [gameFiles(game)] : [],
    esbuild: { jsx: "automatic" },
    // `@/` is `src`, as in vite.config.ts.
    resolve: { alias: [{ find: /^@\//, replacement: `${resolve(WEB_DIR, "src")}/` }] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    ...options,
  });
