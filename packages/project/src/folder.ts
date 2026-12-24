// A game's folder, as the studio reads and writes it: on disk through Node, in the desktop app through Tauri, in memory in tests.
import type { GameFolder } from "./types";

/** Paths are from the game's folder, with "/". One that leaves the folder is never allowed. */
export function isInside(file: string): boolean {
  return file !== "" && !file.startsWith("/") && !file.includes("\\") && file.split("/").every((part) => part !== "" && part !== "." && part !== "..");
}

/** A folder kept in memory: by path, the text of each file. */
export function memoryFolder(start: Record<string, string> = {}): GameFolder & { contents: Map<string, string> } {
  const contents = new Map(Object.entries(start));
  return {
    contents,
    files: async (folder) => [...contents.keys()].filter((file) => file.startsWith(`${folder}/`)).toSorted(),
    read: async (file) => contents.get(file),
    write: async (file, text) => {
      if (!isInside(file)) throw new Error(`${file} is not in the game's folder`);
      contents.set(file, text);
    },
  };
}
