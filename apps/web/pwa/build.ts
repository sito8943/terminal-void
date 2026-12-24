// Writes sw.js in the build folder, with the list of files to keep on the device.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { transformWithEsbuild } from "vite";
import { ACTIVATE_MESSAGE } from "../src/features/update/lib/pwa/messages";

const here = dirname(fileURLToPath(import.meta.url));

/** `root` and `outDir`: as Vite has them. `prefix`: of this game's cache names. */
export async function writeServiceWorker(root: string, outDir: string, prefix: string): Promise<void> {
  const dist = resolve(root, outDir);
  // An IIFE: a service worker is a plain script, with no `export`.
  const { code } = await transformWithEsbuild(readFileSync(join(here, "sw.ts"), "utf8"), "sw.ts", { format: "iife" });
  const template = code.replace("__PREFIX__", JSON.stringify(prefix)).replace("__ACTIVATE__", JSON.stringify(ACTIVATE_MESSAGE));

  const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "sw.js" && !entry.name.startsWith("."))
    .map((entry) => join(entry.parentPath, entry.name).slice(dist.length + 1).split(sep).join("/"))
    .sort();

  const hash = createHash("sha256").update(template);
  for (const file of files) hash.update(file).update(readFileSync(join(dist, file)));
  const version = hash.digest("hex").slice(0, 12);

  // The page is asked for as "./", never as index.html.
  const list = files.map((file) => (file === "index.html" ? "./" : file));
  writeFileSync(join(dist, "sw.js"), template.replace("__VERSION__", JSON.stringify(version)).replace("__FILES__", JSON.stringify(list, null, 2)));
  console.log(`sw.js: version ${version}, ${list.length} files`);
}
