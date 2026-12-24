// The tools are TypeScript; Node can't run them as they are, Vite can (also from node_modules, where a game's project has
// them). `runTypeScript(file)` loads that file and gives its exports.
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

/** Packages whose TypeScript is loaded through Vite even when they are installed, not left to Node. */
const OURS = ["@terminal-void/web", "@terminal-void/kit"];

/** `file`: a path or a `file:` URL. */
export async function runTypeScript(file) {
  const path = file instanceof URL || String(file).startsWith("file:") ? fileURLToPath(file) : file;
  const { module } = await runnerImport(path, { configFile: false, logLevel: "error", ssr: { noExternal: OURS } });
  return module;
}
