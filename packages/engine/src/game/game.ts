import { createCharacter, validateName } from "../character";
import { CLASSES, START_ROOM, type ClassKey } from "../data";
import { fail, line, msg, ref } from "../messages";
import type { StepResult } from "../step/types";
import type { GameState } from "../types";

export function createGame(): GameState {
  return { character: null, phase: { kind: "explore" }, room: START_ROOM, respawn: START_ROOM, searched: [], log: [] };
}

/** Validates the name and replaces any current character with a new one. */
export function newGame(state: GameState, rawName: string, classKey: ClassKey): StepResult {
  const name = rawName.trim();
  const error = validateName(name);
  if (error) return fail(state, error);
  if (!(classKey in CLASSES)) return fail(state, msg("error.unknownClass", { class: classKey }, "error"));

  const character = createCharacter(name, classKey);
  return {
    state: { ...state, character, phase: { kind: "explore" }, room: START_ROOM, respawn: START_ROOM, searched: [] },
    messages: [
      msg("game.welcome", { hero: name, class: ref("class", character.stats.id) }, "good"),
      line("game.waiting", "good"),
      msg("game.carry", { weapon: ref("weapon", character.weapon.id), potions: character.inventory.length }, "good"),
      line("game.begins", "good"),
    ],
  };
}
