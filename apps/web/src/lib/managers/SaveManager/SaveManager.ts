import { deserialize, serialize, type GameState } from "@terminal-void/engine";
import { SAVE_KEY } from "./constants";
import { safeLocalStorage } from "./utils";

/** Persists the game in browser storage. Validation is done by the engine's `deserialize`. */
export class SaveManager {
  private readonly key: string;
  private readonly storage: Storage | null;

  constructor(key: string = SAVE_KEY, storage: Storage | null = safeLocalStorage()) {
    this.key = key;
    this.storage = storage;
  }

  load(): GameState | null {
    try {
      const text = this.storage?.getItem(this.key);
      return text ? deserialize(text) : null;
    } catch {
      return null;
    }
  }

  /** Returns true when the save was written. */
  save(state: GameState): boolean {
    if (!this.storage) return false;
    try {
      this.storage.setItem(this.key, serialize(state));
      return true;
    } catch {
      return false;
    }
  }
}
