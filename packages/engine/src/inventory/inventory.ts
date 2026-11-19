import { applyItem } from "../character";
import { fail, line, msg, ref } from "../messages";
import { maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";

/** Uses the item at `index`. Does nothing at full HP so potions are not wasted. */
export function useItem(state: GameState, c: Character, index: number): StepResult {
  const item = c.inventory[index];
  if (!item) return fail(state, line("error.noSuchItem", "error"));
  if (c.hp >= maxHp(c.stats, c.level)) return { state, messages: [line("inventory.hpFull", "warn")] };

  const healed = applyItem(c, item);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  return {
    state: { ...state, character },
    messages: [msg("inventory.used", { item: ref("item", item.id), hp: character.hp - c.hp }, "good")],
  };
}
