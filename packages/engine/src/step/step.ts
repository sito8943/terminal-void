// Single entry point: step(state, action, rng) → { state, messages }.
// Routes each action to its domain; domains hold the rules.

import { attack, battlePotion, cast, endTurn, flee, toggleReactions, useSkill } from "../battle";
import { fight, move, sneak } from "../explore";
import { decipher, force } from "../features";
import { newGame } from "../game";
import { equip, useItem } from "../inventory";
import { breakCamp, makeCamp, rest } from "../camp";
import { fail, line } from "../messages";
import type { Rng } from "../rng";
import { buy, sell } from "../shop";
import type { GameState } from "../types";
import type { Action, StepResult } from "./types";

export function step(state: GameState, action: Action, rng: Rng): StepResult {
  if (action.type === "newGame") return newGame(state, action.name, action.classKey);

  const c = state.character;
  if (!c) return fail(state, line("error.noCharacter", "error"));

  if (state.phase.kind === "battle") {
    const battle = state.phase;
    switch (action.type) {
      case "attack":
        return attack(state, c, battle, action.target, rng);
      case "cast":
        return cast(state, c, battle, action.spell, action.target, rng);
      case "skill":
        return useSkill(state, c, battle, action.skill, action.target, rng);
      case "usePotion":
        return battlePotion(state, c, battle, action.id, rng);
      case "flee":
        return flee(state, c, battle, rng);
      case "endTurn":
        return endTurn(state, c, battle, rng);
      case "toggleReactions":
        return toggleReactions(state, c, battle);
      default:
        return fail(state, line("error.inBattle", "error"));
    }
  }

  if (state.phase.kind === "encounter") {
    const { enemies } = state.phase;
    switch (action.type) {
      case "fight":
        return fight(state, c, enemies, rng);
      case "sneak":
        return sneak(state, c, enemies, rng);
      default:
        return fail(state, line("error.inEncounter", "error"));
    }
  }

  if (state.phase.kind === "camp") {
    const { turns } = state.phase;
    switch (action.type) {
      case "rest":
        return rest(state, c, turns, rng);
      case "breakCamp":
        return breakCamp(state, turns);
      case "useItem":
        return useItem(state, c, action.index, rng);
      case "equip":
        return equip(state, c, action.id);
      default:
        return fail(state, line("error.inCamp", "error"));
    }
  }

  switch (action.type) {
    case "move":
      return move(state, c, action.to, rng);
    case "force":
      return force(state, c, rng);
    case "decipher":
      return decipher(state, c, rng);
    case "makeCamp":
      return makeCamp(state);
    case "useItem":
      return useItem(state, c, action.index, rng);
    case "buy":
      return buy(state, c, action.kind, action.key);
    case "sell":
      return sell(state, c, action.id);
    case "equip":
      return equip(state, c, action.id);
    case "rest":
    case "breakCamp":
      return fail(state, line("error.notCamping", "error"));
    default:
      return fail(state, line("error.notInBattle", "error"));
  }
}
