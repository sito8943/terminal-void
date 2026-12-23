// Which game of games/ is being built or played: `GAME=<folder>`. Shared by vite.config.ts, play.mjs and check-game.mjs.
// Plain JavaScript: play.mjs runs before there is anything to read TypeScript with.
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const GAMES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../../games");

/** The one that is published, and the one with no `GAME`: package.json's `imports` point at it. */
export const DEFAULT_GAME = "terminal-void";

/** Folders of games/ with a game in them. */
export const listGames = () =>
  readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(GAMES_DIR, entry.name, "src/index.ts")))
    .map((entry) => entry.name)
    .sort();

export function chooseGame(name = process.env.GAME) {
  const id = name || DEFAULT_GAME;
  const games = listGames();
  if (!games.includes(id)) throw new Error(`There is no game "${id}". The games are: ${games.join(", ")}`);
  const dir = join(GAMES_DIR, id);
  const isDefault = id === DEFAULT_GAME;
  const entry = join(dir, "src/index.ts");
  const look = join(dir, "src/look/index.ts");
  return {
    id,
    dir,
    isDefault,
    entry,
    look,
    lookApp: join(dir, "src/look/app.ts"),
    publicDir: join(dir, "public"),
    // Only the default game is what gets published (firebase.json), so no other can be built over it.
    outDir: isDefault ? "dist" : `dist-${id}`,
    alias: isDefault ? [] : [{ find: /^#game$/, replacement: entry }, { find: /^#game\/look$/, replacement: look }],
  };
}
