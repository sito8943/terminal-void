/** Where a value is in a JSON file: the keys to follow. */
export type Path = string[];

/** One change the page asks for. `null` is "nothing there", in `value` and in `was`. */
export interface Edit {
  file: string;
  path: Path;
  value: unknown;
  was?: unknown;
  next?: string;
}

/** A part of a JSON source: where it starts and ends, and where the members of an object are. */
export interface Node {
  start: number;
  end: number;
  isObject: boolean;
  members: Member[];
}

export interface Member {
  /** Only for the members of an object. */
  key?: string;
  keyStart: number;
  value: Node;
}

export interface Dice {
  count: number;
  sides: number;
  bonus: number;
}

export interface Problem {
  level: string;
  where: string;
  message: string;
}

/** What `inspectGame` found. `data` and `look` are missing when they didn't load. */
export interface Found {
  data?: object;
  /** The game's look.json. */
  look?: unknown;
  problems: Problem[];
}

/** What `readForEditing` gives. */
export interface Editable {
  look?: unknown;
  texts: Record<string, unknown>;
  data: object;
  /** By kind, then id: the file. */
  pictures: Record<string, Record<string, string>>;
  /** By id: the file. */
  songs: Record<string, string>;
  wanted: Path[];
  blanksAt: (path: Path) => unknown;
  icons: unknown;
  keepText: unknown;
  campOptions: unknown;
  hideableOptions: unknown;
}

/**
 * A game's folder. Paths are from it, with "/" (`data/items.json`). Node, Tauri and the tests each give one: nothing else here touches files.
 */
export interface GameFolder {
  /** Every file under `folder`, in its inner folders too, from the game's folder and in order; none if it isn't there. */
  files: (folder: string) => Promise<string[]>;
  /** The text of a file; `undefined` if there is none. */
  read: (file: string) => Promise<string | undefined>;
  write: (file: string, text: string) => Promise<void>;
}

/** A file of a game that isn't JSON, and why. */
export interface BrokenFile {
  file: string;
  message: string;
}

/** By kind (areas, enemies…), then by id: the picture's file, from the game's folder. */
export type PictureFiles = Record<string, Record<string, string>>;

/** Every file a game is made of, read once. A JSON file that can't be read is in `broken`, not in the rest. */
export interface GameFiles {
  /** `undefined` if look.json is missing or broken. */
  look: unknown;
  /** By table. */
  data: Record<string, unknown>;
  /** By language. */
  texts: Record<string, unknown>;
  pictures: PictureFiles;
  /** By id: the song's file, from the game's folder. */
  songs: Record<string, string>;
  /** Every file of `public/`, from there. */
  publicFiles: string[];
  broken: BrokenFile[];
}
