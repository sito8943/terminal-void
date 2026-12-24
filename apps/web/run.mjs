// The tools are TypeScript; Node can't run them as they are, Vite can (also from node_modules, where a game's project has
// them). `runTypeScript(file)` loads that file and gives its exports.
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

/** Packages whose TypeScript is loaded through Vite even when they are installed, not left to Node. */
const OURS = ["@terminal-void/web", "@terminal-void/kit"];

/**
 * One loader for the whole run, kept open: the tools import more of themselves later (a command, the studio).
 * No port, no watching, nothing written, so it doesn't keep the program running.
 */
let loader;
const startLoader = () =>
  createServer({
    configFile: false,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    ssr: { noExternal: OURS },
  });

/** `file`: a path or a `file:` URL. */
export async function runTypeScript(file) {
  const path = file instanceof URL || String(file).startsWith("file:") ? fileURLToPath(file) : file;
  loader ??= startLoader();
  return (await loader).ssrLoadModule(path);
}
