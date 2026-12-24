import type { GameData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { canUseItem, drink, itemWasted, usedMessage } from "./utils";

/** Uses the item at `index`. Does nothing if all it restores is full, so potions are not wasted. */
export function useItem(game: GameData, state: GameState, c: Character, index: number, rng: Rng): StepResult {
  const item = c.inventory[index];
  if (!item) return fail(state, line("error.noSuchItem", "error"));
  if (item.type !== "potion") return fail(state, line("inventory.onlyInBattle", "warn"));
  if (!canUseItem(game, c, item)) return { state, messages: [itemWasted(game, c, item)] };

  const { character, drunk } = drink(game, c, item, index, rng);
  return { state: { ...state, character }, messages: [usedMessage(item, drunk)] };
}

/** Equips a weapon from the bag; the one in hand goes to the bag. */
export function equip(state: GameState, c: Character, id: string): StepResult {
  const weapon = c.spareWeapons.find((w) => w.id === id);
  if (!weapon) return fail(state, line("error.noSuchWeapon", "error"));
  const spareWeapons = [...c.spareWeapons.filter((w) => w !== weapon), c.weapon];
  const params = { weapon: ref("item", id), old: ref("item", c.weapon.id) };
  return { state: { ...state, character: { ...c, weapon, spareWeapons } }, messages: [msg("inventory.equipped", params, "good")] };
}
