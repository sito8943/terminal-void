// Writes sw.js in the build folder, with the list of files to keep on the device. Plain JavaScript: it needs Node's APIs.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

export function writeServiceWorker(root, outDir, prefix) {
  const dist = resolve(root, outDir);
  const template = readFileSync(join(here, "sw.js"), "utf8").replace("__PREFIX__", JSON.stringify(prefix));

  const files = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "sw.js" && !entry.name.startsWith("."))
    .map((entry) => join(entry.parentPath, entry.name).slice(dist.length + 1).split(sep).join("/"))
    .sort();

  const hash = createHash("sha256").update(template);
  for (const file of files) hash.update(file).update(readFileSync(join(dist, file)));
  const version = hash.digest("hex").slice(0, 12);

  // The page is asked for as "./", never as index.html.
  const list = files.map((file) => (file === "index.html" ? "./" : file));
  writeFileSync(join(dist, "sw.js"), template.replace("__VERSION__", version).replace("__FILES__", JSON.stringify(list, null, 2)));
  console.log(`sw.js: version ${version}, ${list.length} files`);
}
