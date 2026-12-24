// No `../` imports where the code has an alias: `@/` is the folder's `src`.
// `pnpm check-imports` lists them and fails; `pnpm check-imports --fix` rewrites them.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

/** Folders whose files import with `@/`, each one the folder `@` stands for. */
const ALIASED = ["apps/web/src", "packages/kit/page/src"];

const SOURCE = /\.(ts|tsx|mts|js|mjs)$/;
const SPECIFIER = /(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+|\bvi\.mock\(\s*)(["'])(\.\.\/[^"']*)\2/g;

const filesIn = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : filesIn(path);
    return SOURCE.test(entry.name) ? [path] : [];
  });

/** The file's code with every `../` specifier written from `@/`, how many it changed and how many it couldn't. */
const aliased = (code: string, file: string, src: string) => {
  let count = 0;
  let outside = 0;
  const fixed = code.replace(SPECIFIER, (whole, start: string, quote: string, specifier: string) => {
    const target = relative(src, resolve(dirname(file), specifier)).split("\\").join(posix.sep);
    // Outside `src`, `@/` can't name it: it stays, and is listed.
    if (target.startsWith("..")) {
      outside += 1;
      return whole;
    }
    count += 1;
    return `${start}${quote}@/${target}${quote}`;
  });
  return { fixed, count, outside };
};

const fix = process.argv.includes("--fix");
const found: string[] = [];

for (const folder of ALIASED) {
  const src = join(ROOT, folder);
  for (const file of filesIn(src)) {
    const { fixed, count, outside } = aliased(readFileSync(file, "utf8"), file, src);
    if (fix && count > 0) writeFileSync(file, fixed);
    const left = (fix ? 0 : count) + outside;
    if (left > 0) found.push(`${relative(ROOT, file)}: ${left}`);
  }
}

if (found.length > 0) {
  console.error(`Imports with "../" (use "@/", or run with --fix):\n${found.join("\n")}`);
  process.exitCode = 1;
}
