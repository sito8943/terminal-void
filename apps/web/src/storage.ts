import { deserialize, serialize, type GameState } from "@terminal-void/engine";

const SAVE_KEY = "terminal-void:save";

export function loadSave(): GameState | null {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    return text ? deserialize(text) : null;
  } catch {
    return null;
  }
}

/** Returns true when the save was written. */
export function writeSave(state: GameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, serialize(state));
    return true;
  } catch {
    return false;
  }
}
