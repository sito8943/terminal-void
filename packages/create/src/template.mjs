// The starter game, without what only belongs to the engine's repo.
import { cpSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { PACKED_TEMPLATE, REPO_ONLY, STARTER_FOLDERS, STARTER_SOURCE } from "./constants.mjs";

/** In the repo, the starter itself, so there is no second copy to keep up to date. */
export const templateDir = () => (existsSync(STARTER_SOURCE) ? STARTER_SOURCE : PACKED_TEMPLATE);

export function copyStarter(from, to) {
  const skip = new Set(REPO_ONLY);
  for (const folder of STARTER_FOLDERS) {
    cpSync(join(from, folder), join(to, folder), {
      recursive: true,
      filter: (source) => !skip.has(relative(from, source).split(sep).join("/")) && !source.endsWith(".DS_Store"),
    });
  }
}
