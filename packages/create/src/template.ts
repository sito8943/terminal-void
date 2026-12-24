// The starter game, without what only belongs to the engine's repo.
import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";
import { PACKED_TEMPLATE, STARTER_PARTS, STARTER_SOURCE } from "./constants";

/** In the repo, the starter itself, so there is no second copy to keep up to date. */
export const templateDir = () => (existsSync(STARTER_SOURCE) ? STARTER_SOURCE : PACKED_TEMPLATE);

export function copyStarter(from: string, to: string): void {
  for (const part of STARTER_PARTS.filter((wanted) => existsSync(join(from, wanted)))) {
    cpSync(join(from, part), join(to, part), { recursive: true, filter: (source) => !source.endsWith(".DS_Store") });
  }
}
