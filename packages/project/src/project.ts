// Everything the studio's page shows and edits of a game, read from its folder.
import { CAMP_OPTIONS, OPTION_ICONS, wantedTexts } from "@terminal-void/checker";
import { blanksAt, STORY_KEYS } from "@terminal-void/loader";
import { LOOK_FILE, readGameFiles } from "./files";
import { inspectGame, type WhichGame } from "./inspect";
import { editingOf, snapshotOf } from "./snapshot";
import type { GameFolder } from "./types";

export interface ProjectOptions extends WhichGame {
  /** The engine's own icons, for the menus. */
  icons: unknown;
  /** Where the maker put the rooms (studio.json's `map`). */
  places: unknown;
  /** The address the page shows a picture from. `file`: from the game's folder. */
  pictureUrl: (file: string) => string;
}

/** What the studio shows (`snapshotOf`) and what it can edit (`editing`), with the pictures' files by kind and id. */
export async function readProject(folder: GameFolder, { id, external, icons, places, pictureUrl }: ProjectOptions) {
  const files = await readGameFiles(folder);
  const found = inspectGame(files, { id, external });
  const editable = {
    look: files.broken.some(({ file }) => file === LOOK_FILE) ? undefined : files.look,
    texts: files.texts,
    data: files.data,
    pictures: files.pictures,
    wanted: [...(found.data ? wantedTexts(found.data) : []), ...STORY_KEYS.map((key) => ["story", key])],
    blanksAt: (path: readonly string[]) => blanksAt(path, files.data),
    icons,
    /** The options whose text players need to read, because it changes. */
    keepText: Object.keys(OPTION_ICONS).filter((option) => OPTION_ICONS[option as keyof typeof OPTION_ICONS]),
    campOptions: CAMP_OPTIONS,
  };
  return {
    project: { ...snapshotOf(found, id), editing: editingOf(editable, places, pictureUrl) },
    pictures: files.pictures,
  };
}
