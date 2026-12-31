// Everything the studio's page shows and edits of a game, read from its folder.
import { CAMP_OPTIONS, HIDEABLE_OPTIONS, OPTION_ICONS, wantedTexts } from "@terminal-void/checker";
import { blanksAt, STORY_KEYS } from "@terminal-void/loader";
import { LOOK_FILE, readGameFiles } from "./files";
import { inspectGame, type WhichGame } from "./inspect";
import { editingOf, snapshotOf } from "./snapshot";
import type { GameFolder } from "./types";

export interface ProjectOptions extends WhichGame {
  /** The engine's own icons, for the menus. */
  icons: unknown;
  /** What studio.json has: where the maker put the rooms and the screens. */
  studio: unknown;
  /** The address the page shows a picture, or plays a song, from. `file`: from the game's folder. */
  pictureUrl: (file: string) => string;
}

/** What the studio shows (`snapshotOf`) and what it can edit (`editing`), with the files of the pictures (by kind and id) and of the songs (by id). */
export async function readProject(folder: GameFolder, { id, external, icons, studio, pictureUrl }: ProjectOptions) {
  const files = await readGameFiles(folder);
  const found = inspectGame(files, { id, external });
  const editable = {
    look: files.broken.some(({ file }) => file === LOOK_FILE) ? undefined : files.look,
    texts: files.texts,
    data: files.data,
    pictures: files.pictures,
    songs: files.songs,
    wanted: [...(found.data ? wantedTexts(found.data) : []), ...STORY_KEYS.map((key) => ["story", key])],
    blanksAt: (path: readonly string[]) => blanksAt(path, files.data),
    icons,
    /** The options whose text players need to read, because it changes. */
    keepText: Object.keys(OPTION_ICONS).filter((option) => OPTION_ICONS[option as keyof typeof OPTION_ICONS]),
    campOptions: CAMP_OPTIONS,
    hideableOptions: HIDEABLE_OPTIONS,
  };
  return {
    project: { ...snapshotOf(found, id), editing: editingOf(editable, studio, pictureUrl) },
    pictures: files.pictures,
    songs: files.songs,
  };
}
