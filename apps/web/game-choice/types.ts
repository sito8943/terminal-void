export interface GameChoice {
  /** The folder's name. */
  id: string;
  dir: string;
  isDefault: boolean;
  /** A project of its own (`GAME_DIR`), not a folder of games/. */
  external: boolean;
  /** look.json: how the game looks. */
  lookFile: string;
  publicDir: string;
  /** Build folder: inside apps/web, or the project's own dist. */
  outDir: string;
  /** Vite's cache, for a project of its own. */
  cacheDir: string | undefined;
  /** Where the terminal version keeps the game. */
  playFile: string;
}

/** A file of a game that isn't JSON, and why. */
export interface BrokenFile {
  file: string;
  message: string;
}

/** By kind (areas, enemies…), then by id: the picture's path. */
export type PictureFiles = Record<string, Record<string, string>>;
