// Save / load as JSON text. The engine only (de)serializes; the UI decides where to store it.
// Saves keep the character and the battle log. Loading always lands in the explore phase.

import type { GameState } from "../types";
import { SAVE_VERSION } from "./constants";
import type { SaveFileV1 } from "./types";
import { fromPythonSave, isObject, parseCharacter } from "./utils";

export function serialize(state: GameState): string {
  if (!state.character) throw new Error("Nothing to save: no character.");
  const save: SaveFileV1 = { version: SAVE_VERSION, character: state.character, log: state.log };
  return JSON.stringify(save);
}

/** Parses a save (this engine's format or the Python midterm's game_data.json). Null if invalid. */
export function deserialize(text: string): GameState | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data)) return null;

  const character =
    data.version === SAVE_VERSION ? parseCharacter(data.character) : fromPythonSave(data);
  if (!character) return null;

  const log = Array.isArray(data.log) ? data.log.filter((l): l is string => typeof l === "string") : [];
  return { character, phase: { kind: "explore" }, log };
}
