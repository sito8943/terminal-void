import { applyItem } from "../character";
import { fail, msg } from "../messages";
import { maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";

/** Uses the item at `index`. Does nothing at full HP so potions are not wasted. */
export function useItem(state: GameState, c: Character, index: number): StepResult {
  const item = c.inventory[index];
  if (!item) return fail(state, "There is no such item in your bag.");
  if (c.hp >= maxHp(c.stats, c.level)) return { state, messages: [msg("Your HP is already full.", "warn")] };

  const healed = applyItem(c, item);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  return {
    state: { ...state, character },
    messages: [msg(`You used ${item.name} and recovered ${character.hp - c.hp} HP.`, "good")],
  };
}
