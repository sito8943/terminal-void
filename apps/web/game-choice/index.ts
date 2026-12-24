// Which game is being built or played: one of games/ (`GAME=<folder>`), or a project of its own anywhere else
// (`GAME_DIR=<path>`). Shared by vite.config.ts and tooling/.
import { existsSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DATA_FOLDER, LOOK_FILE, TEXTS_FOLDER } from "./files";
import type { GameChoice } from "./types";

export * from "./files";
export { gameFiles } from "./plugin";
export type * from "./types";

export const WEB_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** Only in the engine's repo: an installed app has no games of its own. */
const GAMES_DIR = resolve(WEB_DIR, "../../games");

/** The one that is published, and the one with no `GAME`. */
export const DEFAULT_GAME = "terminal-void";

/** What a folder needs to be a game. */
export const GAME_FILES = [LOOK_FILE, DATA_FOLDER, TEXTS_FOLDER, "public"];

/** Folders of games/ with a game in them. */
export const listGames = (): string[] =>
  existsSync(GAMES_DIR)
    ? readdirSync(GAMES_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join(GAMES_DIR, entry.name, LOOK_FILE)))
        .map((entry) => entry.name)
        .toSorted()
    : [];

const paths = (dir: string) => ({ dir, lookFile: join(dir, LOOK_FILE), publicDir: join(dir, "public") });

/** A game that lives in its own project. What the tools write stays in that folder. */
export function projectGame(path: string): GameChoice {
  const dir = resolve(path);
  const missing = GAME_FILES.filter((file) => !existsSync(join(dir, file)));
  if (missing.length > 0) throw new Error(`${dir} is not a game: it has no ${missing.join(", ")}`);
  return {
    ...paths(dir),
    id: basename(dir),
    isDefault: false,
    external: true,
    outDir: join(dir, "dist"),
    cacheDir: join(dir, ".cache/vite"),
    playFile: join(dir, ".play/game.json"),
  };
}

/** Without a name, the project of `GAME_DIR` or the game `GAME` says. Throws, with the list of games, for a name that isn't one. */
export function chooseGame(name?: string): GameChoice {
  if (name === undefined && process.env.GAME_DIR) return projectGame(process.env.GAME_DIR);
  const id = name || process.env.GAME || DEFAULT_GAME;
  const games = listGames();
  if (!games.includes(id)) {
    throw new Error(games.length > 0 ? `There is no game "${id}". The games are: ${games.join(", ")}` : `Say where your game is: GAME_DIR=<folder>`);
  }
  const isDefault = id === DEFAULT_GAME;
  return {
    ...paths(join(GAMES_DIR, id)),
    id,
    isDefault,
    external: false,
    // Only the default game is what gets published (firebase.json), so no other can be built over it.
    outDir: isDefault ? "dist" : `dist-${id}`,
    cacheDir: undefined,
    playFile: join(WEB_DIR, `.play/${isDefault ? "game" : id}.json`),
  };
}
