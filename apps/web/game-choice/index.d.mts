import type { Plugin } from "vite";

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

/** apps/web, wherever it is installed. */
export const WEB_DIR: string;
export const DEFAULT_GAME: string;
export const GAME_FILES: string[];
/** What look.json holds. Throws, naming the file, if it isn't JSON. */
export function readLook(dir: string): unknown;
/** Makes `#game` and `#game/look` from the game's files. */
export function gameFiles(game: Pick<GameChoice, "dir">): Plugin;
export function listGames(): string[];
export function projectGame(dir: string): GameChoice;
/** Without a name, the project of `GAME_DIR` or the game `GAME` says. Throws for a name that isn't one. */
export function chooseGame(name?: string): GameChoice;
