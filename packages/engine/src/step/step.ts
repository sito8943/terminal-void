// Single entry point: step(state, action, rng) → { state, messages }.
// Routes each action to its domain; domains hold the rules.

import { attack, battlePotion, cast, endTurn, flee, throwItem, toggleReactions, useSkill } from "../battle";
import { fight, move, sneak } from "../explore";
import { tryFeature } from "../features";
import { newGame } from "../game";
import { talk } from "../npcs";
import { acceptQuest, declineQuest } from "../quests/quests";
import { withoutOffer } from "../quests/utils";
import type { GameData } from "../game-data";
import { equip, useItem } from "../inventory";
import { breakCamp, makeCamp, rest } from "../camp";
import { fail, line } from "../messages";
import type { Rng } from "../rng";
import { buy, sell } from "../shop";
import { startSpar } from "../spar";
import type { GameState } from "../types";
import type { Action, StepResult } from "./types";

export function step(game: GameData, before: GameState, action: Action, rng: Rng): StepResult {
  // An offer is only there to be answered: any other action drops it.
  const state = action.type === "acceptQuest" || action.type === "declineQuest" ? before : withoutOffer(before);
  if (action.type === "newGame") return newGame(game, state, action.name, action.classKey, action.raceKey, action.genderKey);

  const c = state.character;
  if (!c) return fail(state, line("error.noCharacter", "error"));

  if (state.phase.kind === "battle") {
    const battle = state.phase;
    switch (action.type) {
      case "attack":
        return attack(game, state, c, battle, action.target, rng);
      case "cast":
        return cast(game, state, c, battle, action.spell, action.target, rng);
      case "skill":
        return useSkill(game, state, c, battle, action.skill, action.target, rng);
      case "usePotion":
        return battlePotion(game, state, c, battle, action.id, rng);
      case "throwItem":
        return throwItem(game, state, c, battle, action.id, action.target, rng);
      case "flee":
        return flee(game, state, c, battle, rng);
      case "endTurn":
        return endTurn(game, state, c, battle, rng);
      case "toggleReactions":
        return toggleReactions(game, state, c, battle, rng);
      default:
        return fail(state, line("error.inBattle", "error"));
    }
  }

  if (state.phase.kind === "encounter") {
    const { enemies } = state.phase;
    switch (action.type) {
      case "fight":
        return fight(game, state, c, enemies, rng);
      case "sneak":
        return sneak(game, state, c, enemies, rng);
      default:
        return fail(state, line("error.inEncounter", "error"));
    }
  }

  if (state.phase.kind === "camp") {
    const { turns } = state.phase;
    switch (action.type) {
      case "rest":
        return rest(game, state, c, turns, rng);
      case "breakCamp":
        return breakCamp(state, turns);
      case "useItem":
        return useItem(game, state, c, action.index, rng);
      case "equip":
        return equip(state, c, action.id);
      default:
        return fail(state, line("error.inCamp", "error"));
    }
  }

  switch (action.type) {
    case "move":
      return move(game, state, c, action.to, rng);
    case "tryFeature":
      return tryFeature(game, state, c, rng, action.check);
    case "talk":
      return talk(game, state, c, rng, action.npc);
    case "acceptQuest":
      return acceptQuest(game, state, c, rng);
    case "declineQuest":
      return declineQuest(game, state);
    case "spar":
      return startSpar(game, state, c, rng);
    case "makeCamp":
      return makeCamp(game, state);
    case "useItem":
      return useItem(game, state, c, action.index, rng);
    case "buy":
      return buy(game, state, c, action.key);
    case "sell":
      return sell(game, state, c, action.id);
    case "equip":
      return equip(state, c, action.id);
    case "rest":
    case "breakCamp":
      return fail(state, line("error.notCamping", "error"));
    default:
      return fail(state, line("error.notInBattle", "error"));
  }
}
