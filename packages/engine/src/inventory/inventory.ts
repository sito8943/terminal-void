import { applyItem } from "../character";
import type { GameData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import { formatDice } from "../dice";
import type { Rng } from "../rng";
import { maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";

/** Uses the item at `index`. Does nothing at full HP so potions are not wasted. */
export function useItem(game: GameData, state: GameState, c: Character, index: number, rng: Rng): StepResult {
  const item = c.inventory[index];
  if (!item) return fail(state, line("error.noSuchItem", "error"));
  if (c.hp >= maxHp(game, c.stats, c.level)) return { state, messages: [line("inventory.hpFull", "warn")] };

  const { character: healed, hpRoll } = applyItem(game, c, item, rng);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  const dice = item.effect.hp ? formatDice(item.effect.hp) : "";
  const params = { item: ref("item", item.id), hp: character.hp - c.hp, dice, diceRoll: hpRoll };
  return { state: { ...state, character }, messages: [msg("inventory.used", params, "good")] };
}

/** Equips a weapon from the bag; the one in hand goes to the bag. */
export function equip(state: GameState, c: Character, id: string): StepResult {
  const weapon = c.spareWeapons.find((w) => w.id === id);
  if (!weapon) return fail(state, line("error.noSuchWeapon", "error"));
  const spareWeapons = [...c.spareWeapons.filter((w) => w !== weapon), c.weapon];
  const params = { weapon: ref("weapon", id), old: ref("weapon", c.weapon.id) };
  return { state: { ...state, character: { ...c, weapon, spareWeapons } }, messages: [msg("inventory.equipped", params, "good")] };
}
