import type { GameData } from "../game-data";
import { pick, type Rng } from "../rng";

/** Where names for anyone (any race, any gender) are kept in `names`. */
const ANY = "any";

/** What a race's row has for a gender, plus what it has for any gender. */
const listOf = (game: GameData, race: string, gender: string | undefined): readonly string[] => {
  const row = game.names?.[race] ?? {};
  return [...(gender === undefined || gender === ANY ? [] : (row[gender] ?? [])), ...(row[ANY] ?? [])];
};

/**
 * A name for a made-up character, picked with the rng: the race's names for the gender (and for any gender); a subrace with none
 * goes to its race's; then the names for any race. Undefined if the game has no name to give.
 */
export function nameFor(game: GameData, race: string | undefined, gender: string | undefined, rng: Rng): string | undefined {
  const parent = race === undefined ? undefined : game.races?.[race]?.of;
  const rows = [race, parent, ANY].filter((key): key is string => key !== undefined);
  for (const key of rows) {
    const names = listOf(game, key, gender);
    if (names.length > 0) return pick(rng, names);
  }
  return undefined;
}
