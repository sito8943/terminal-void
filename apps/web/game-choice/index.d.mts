export interface GameChoice {
  /** The folder in games/. */
  id: string;
  dir: string;
  isDefault: boolean;
  /** src/index.ts and src/look/index.ts of the game. */
  entry: string;
  look: string;
  lookApp: string;
  publicDir: string;
  /** Build folder, inside apps/web. */
  outDir: string;
  /** Points `#game` and `#game/look` at this game (empty for the default one). */
  alias: { find: RegExp; replacement: string }[];
}

export const DEFAULT_GAME: string;
export function listGames(): string[];
/** Without a name, the one `GAME` says. Throws, with the list of games, for a name that isn't one. */
export function chooseGame(name?: string): GameChoice;
