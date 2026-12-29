// The HP and MP a race gives its heroes back at the start of each of their turns in battle.

import { raceOf } from "../character";
import type { GameData } from "../game-data";
import { msg } from "../messages";
import { maxHp, maxMp } from "../stats";
import type { Turn } from "./types";
import { say } from "./utils";

/** What a share of `most` gives back, 1 at least, up to what is missing. */
const partOf = (most: number, now: number, share = 0): number => (share <= 0 ? 0 : Math.max(Math.min(Math.max(Math.floor(most * share), 1), most - now), 0));

/** The hero's `regeneratesHp` and `regeneratesMp`, as an enemy's. */
export function heroRegenerates(game: GameData, turn: Turn): Turn {
  const c = turn.character;
  const race = raceOf(game, c.race);
  const hp = partOf(maxHp(game, c.stats, c.level), c.hp, race?.regeneratesHp);
  const mp = partOf(maxMp(game, c.stats, c.level), c.mp, race?.regeneratesMp);
  let next = turn;
  if (hp > 0) next = say({ ...next, character: { ...next.character, hp: c.hp + hp } }, msg("battle.regenerates", { enemy: c.name, hp }, "good"));
  if (mp > 0) next = say({ ...next, character: { ...next.character, mp: c.mp + mp } }, msg("battle.regeneratesMp", { enemy: c.name, mp }, "good"));
  return next;
}
