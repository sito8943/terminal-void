// Enemies that call others into the battle, with a skill or a spell.

import type { GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Enemy, Name } from "../types";
import { createGroup } from "./group";
import type { Turn } from "./types";
import { say } from "./utils";

/** The ones called act after everyone else, from the next round. `what`: the skill or spell that called them. */
export function summon(game: GameData, turn: Turn, caller: Enemy, what: Name, keys: readonly string[]): Turn {
  const called = createGroup(game, keys);
  const joined = { ...turn, enemies: [...turn.enemies, ...called], order: [...turn.order, ...called.map((_, i) => turn.enemies.length + i)] };
  return say(joined, msg("boss.raises", { enemy: nameOf(caller), skill: what, enemies: called.map(nameOf) }, "bad"));
}
