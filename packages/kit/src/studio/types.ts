import type { Tools } from "../types";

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
  wanted: Path[];
  blanksAt: (path: Path) => unknown;
  icons: unknown;
  keepText: unknown;
  campOptions: unknown;
}

/** What the studio needs of the web app's tools. */
export type StudioTools = Pick<Tools, "inspectGame" | "loaderServer" | "readForEditing" | "startDevServer">;

export interface StudioServerOptions {
  /** The folder of the built page. */
  page: string;
  /** What to show. */
  snapshot: () => unknown;
  /** The file of a picture of the game, if it has it. */
  pictureAt: (address: string) => string | undefined;
  /** The address of the running game. */
  openGame: () => Promise<string>;
  /** Writes the edits, or throws an EditError. */
  edit: (edits: unknown) => void;
  port: number;
}

export interface StudioServer {
  url: string;
  /** Tells the open pages to ask again. */
  changed: () => void;
  close: () => Promise<void>;
}
