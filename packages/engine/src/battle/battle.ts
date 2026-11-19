import { applyItem } from "../character";
import { FLEE_CHANCE } from "../data";
import { appendLog } from "../log";
import { msg, story } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState } from "../types";
import { finishTurn, hit } from "./utils";

export function attack(state: GameState, c: Character, enemy: Enemy): StepResult {
  const r = hit(c, enemy);
  return finishTurn(state, { character: c, enemy: r.target, lines: [r.line] }, true);
}

/** Drinks the first potion. With no potions, nothing happens (no enemy turn). */
export function battlePotion(state: GameState, c: Character, enemy: Enemy): StepResult {
  const index = c.inventory.findIndex((i) => i.type === "potion");
  const potion = c.inventory[index];
  if (!potion) return { state, messages: [msg("You have no potions!", "warn")] };

  const healed = applyItem(c, potion);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  const line = `${c.name} used ${potion.name} and recovered ${character.hp - c.hp} HP.`;
  return finishTurn(state, { character, enemy, lines: [line] }, true);
}

/** Escapes with FLEE_CHANCE; on failure the enemy attacks. */
export function flee(state: GameState, c: Character, enemy: Enemy, rng: Rng): StepResult {
  if (rng() >= FLEE_CHANCE) {
    return finishTurn(
      state,
      {
        character: c,
        enemy,
        lines: ["You failed to escape!"],
        logLines: [`${c.name} failed to flee from ${enemy.name}`],
      },
      true,
    );
  }
  return {
    state: { ...state, phase: { kind: "explore" }, log: appendLog(state.log, `${c.name} fled from ${enemy.name}`) },
    messages: story(["You run as fast as you can...", "You escaped!"], "warn"),
  };
}
