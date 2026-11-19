import { applyItem } from "../character";
import { FLEE_CHANCE } from "../data";
import { appendLog } from "../log";
import { line, msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState } from "../types";
import { finishTurn, hit } from "./utils";

export function attack(state: GameState, c: Character, enemy: Enemy): StepResult {
  const r = hit(c, enemy);
  return finishTurn(state, { character: c, enemy: r.target, messages: [r.message] }, true);
}

/** Drinks the first potion. With no potions, nothing happens (no enemy turn). */
export function battlePotion(state: GameState, c: Character, enemy: Enemy): StepResult {
  const index = c.inventory.findIndex((i) => i.type === "potion");
  const potion = c.inventory[index];
  if (!potion) return { state, messages: [line("battle.noPotions", "warn")] };

  const healed = applyItem(c, potion);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  const message = msg("battle.potion", { hero: c.name, item: ref("item", potion.id), hp: character.hp - c.hp });
  return finishTurn(state, { character, enemy, messages: [message] }, true);
}

/** Escapes with FLEE_CHANCE; on failure the enemy attacks. */
export function flee(state: GameState, c: Character, enemy: Enemy, rng: Rng): StepResult {
  const logEntry = { hero: c.name, enemy: nameOf(enemy) };
  if (rng() >= FLEE_CHANCE) {
    return finishTurn(
      state,
      {
        character: c,
        enemy,
        messages: [line("battle.fleeFailed")],
        logEntries: [msg("log.fleeFailed", logEntry)],
      },
      true,
    );
  }
  return {
    state: { ...state, phase: { kind: "explore" }, log: appendLog(state.log, msg("log.fled", logEntry)) },
    messages: [line("battle.flee.1", "warn"), line("battle.flee.2", "warn")],
  };
}
