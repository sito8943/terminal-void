// Single entry point: step(state, action, rng) → { state, messages }.
// Routes each action to its domain; domains hold the rules.

import { attack, battlePotion, flee } from "../battle";
import { explore } from "../explore";
import { newGame } from "../game";
import { useItem } from "../inventory";
import { fail } from "../messages";
import type { Rng } from "../rng";
import { buy } from "../shop";
import type { GameState } from "../types";
import type { Action, StepResult } from "./types";

export function step(state: GameState, action: Action, rng: Rng): StepResult {
  if (action.type === "newGame") return newGame(state, action.name, action.classKey);

  const c = state.character;
  if (!c) return fail(state, "No character yet. Start a new game first.");

  if (state.phase.kind === "battle") {
    const enemy = state.phase.enemy;
    switch (action.type) {
      case "attack":
        return attack(state, c, enemy);
      case "usePotion":
        return battlePotion(state, c, enemy);
      case "flee":
        return flee(state, c, enemy, rng);
      default:
        return fail(state, "You can't do that in the middle of a battle!");
    }
  }

  switch (action.type) {
    case "explore":
      return explore(state, c, rng);
    case "useItem":
      return useItem(state, c, action.index);
    case "buy":
      return buy(state, c, action.kind, action.key);
    default:
      return fail(state, "There is nothing to fight here.");
  }
}
