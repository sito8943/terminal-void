// What enemies leave when they fall.

import { canReceive, createItem, receive } from "../character";
import type { GameData } from "../game-data";
import type { Rng } from "../rng";
import type { Character, Enemy, Item } from "../types";

/** Tries each drop of a fallen enemy. What the hero has no use for (see canReceive) never drops, and a sure one takes no roll. */
export function collectDrops(game: GameData, before: Character, { drops = [] }: Enemy, rng: Rng): { character: Character; items: Item[] } {
  let character = before;
  const items: Item[] = [];
  for (const { item: key, chance } of drops) {
    const item = createItem(game, key);
    if (!canReceive(character, item) || (chance < 1 && rng() >= chance)) continue;
    character = receive(character, item);
    items.push(item);
  }
  return { character, items };
}
