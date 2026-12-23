import { serialize, type GameState } from "@terminal-void/engine";
import { deserialize } from "../../engine";
import { CORRUPT_SAVE_KEY, SAVE_KEY } from "./constants";
import type { LoadResult } from "./types";
import { safeLocalStorage } from "./utils";

/** Persists the game in browser storage. Validation is done by the engine's `deserialize`. */
export class SaveManager {
  private readonly key: string;
  private readonly storage: Storage | null;

  constructor(key: string = SAVE_KEY, storage: Storage | null = safeLocalStorage()) {
    this.key = key;
    this.storage = storage;
  }

  /** An unreadable save is reported as `corrupt` (not as "no save") and copied to the backup key. */
  load(): LoadResult {
    const text = this.read();
    if (!text) return { status: "empty" };
    const state = deserialize(text);
    return state ? { status: "ok", state } : { status: "corrupt", backedUp: this.backUp(text) };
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

  private read(): string | null {
    try {
      return this.storage?.getItem(this.key) ?? null;
    } catch (error) {
      console.warn("Could not read the save", error);
      return null;
    }
  }

  private backUp(text: string): boolean {
    try {
      this.storage?.setItem(CORRUPT_SAVE_KEY, text);
      return true;
    } catch (error) {
      console.warn("Could not back up the unreadable save", error);
      return false;
    }
  }
}
