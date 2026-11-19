// Save / load as JSON text. The engine only (de)serializes; the UI decides where to store it.
// Saves keep the character and the battle log. Loading always lands in the explore phase.

import type { GameState } from "../types";
import { SAVE_VERSION } from "./constants";
import type { SaveFileV2 } from "./types";
import { fromPythonSave, isObject, parseCharacter, parseLog } from "./utils";

export function serialize(state: GameState): string {
  if (!state.character) throw new Error("Nothing to save: no character.");
  const save: SaveFileV2 = { version: SAVE_VERSION, character: state.character, log: state.log };
  return JSON.stringify(save);
}

/** Parses a save (v2, v1 or the Python midterm's game_data.json). Null if invalid. */
export function deserialize(text: string): GameState | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data)) return null;

  const character =
    data.version === 1 || data.version === SAVE_VERSION ? parseCharacter(data.character) : fromPythonSave(data);
  if (!character) return null;

  // v1 logs were English strings: dropped.
  const log = data.version === SAVE_VERSION ? parseLog(data.log) : [];
  return { character, phase: { kind: "explore" }, log };
}
