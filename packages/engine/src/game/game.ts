import { createCharacter, validateName } from "../character";
import { CLASSES, type ClassKey } from "../data";
import { fail, story } from "../messages";
import type { StepResult } from "../step/types";
import type { GameState } from "../types";

export function createGame(): GameState {
  return { character: null, phase: { kind: "explore" }, log: [] };
}

/** Validates the name and replaces any current character with a new one. */
export function newGame(state: GameState, rawName: string, classKey: ClassKey): StepResult {
  const name = rawName.trim();
  const error = validateName(name);
  if (error) return fail(state, error);
  if (!(classKey in CLASSES)) return fail(state, `Unknown class: ${classKey}`);

  const character = createCharacter(name, classKey);
  return {
    state: { ...state, character, phase: { kind: "explore" } },
    messages: story(
      [
        `Welcome, ${name} the ${character.stats.name}...`,
        "The terminal void has been waiting for you.",
        `You carry a ${character.weapon.name} and ${character.inventory.length} potions. Use them wisely.`,
        "Your adventure begins now.",
      ],
      "good",
    ),
  };
}
