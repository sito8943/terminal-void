// A game's folder on disk, for what reads and changes it (`@terminal-void/project`).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { isInside, type GameFolder } from "@terminal-void/project";

/** Paths from the game's folder, with "/"; none of them can leave it. */
export function nodeFolder(dir: string): GameFolder {
  const at = (file: string) => {
    if (!isInside(file)) throw new Error(`${file} is not in the game's folder`);
    return join(dir, file);
  };
  return {
    files: async (folder) => {
      const inside = at(folder);
      if (!existsSync(inside)) return [];
      return readdirSync(inside, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join("/"))
        .toSorted();
    },
    read: async (file) => {
      const path = at(file);
      return existsSync(path) ? readFileSync(path, "utf8") : undefined;
    },
    write: async (file, text) => {
      const path = at(file);
      // A new game writes into folders that aren't there yet.
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    },
  };
}
