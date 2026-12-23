export interface GameChoice {
  /** The folder's name. */
  id: string;
  dir: string;
  isDefault: boolean;
  /** A project of its own (`GAME_DIR`), not a folder of games/. */
  external: boolean;
  /** src/index.ts and src/look/index.ts of the game. */
  entry: string;
  look: string;
  lookApp: string;
  publicDir: string;
  /** Build folder: inside apps/web, or the project's own dist. */
  outDir: string;
  /** Vite's cache, for a project of its own. */
  cacheDir: string | undefined;
  /** Where the terminal version keeps the game. */
  playFile: string;
  /** Points `#game` and `#game/look` at this game (empty for the default one). */
  alias: { find: RegExp; replacement: string }[];
}

/** apps/web, wherever it is installed. */
export const WEB_DIR: string;
export const DEFAULT_GAME: string;
export const GAME_FILES: string[];
export function listGames(): string[];
export function projectGame(dir: string): GameChoice;
/** Without a name, the project of `GAME_DIR` or the game `GAME` says. Throws for a name that isn't one. */
export function chooseGame(name?: string): GameChoice;
