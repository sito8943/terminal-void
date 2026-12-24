import { serialize, type GameState } from "@terminal-void/engine";
import { deserialize } from "@/shared/lib/engine";
import { CURRENT_KEY, SAVE_KEY } from "./constants";
import type { LoadResult } from "./types";
import { corruptKey, safeLocalStorage, slotKey } from "./utils";

/** Persists the heroes in browser storage, one per slot. Validation is done by the engine's `deserialize`. */
export class SaveManager {
  private readonly slots: number;
  private readonly storage: Storage | null;

  constructor(slots: number, storage: Storage | null = safeLocalStorage()) {
    this.slots = slots;
    this.storage = storage;
  }

  /** An unreadable save is reported as `corrupt` (not as "no save") and copied to its backup key. */
  load(): LoadResult {
    const heroes: LoadResult["heroes"] = {};
    const corrupt: LoadResult["corrupt"] = [];
    for (let slot = 1; slot <= this.slots; slot++) {
      const text = this.read(slotKey(SAVE_KEY, slot));
      if (!text) continue;
      const state = deserialize(text);
      if (state?.character) heroes[slot] = state;
      else corrupt.push({ slot, backedUp: this.write(corruptKey(SAVE_KEY, slot), text) });
    }
    const last = Number(this.read(CURRENT_KEY));
    return { slot: heroes[last] ? last : Number(Object.keys(heroes)[0] ?? 1), heroes, corrupt };
  }

  /** Returns true when the save was written. */
  save(slot: number, state: GameState): boolean {
    return this.write(slotKey(SAVE_KEY, slot), serialize(state));
  }

  /** Returns true when the hero is gone. */
  remove(slot: number): boolean {
    try {
      this.storage?.removeItem(slotKey(SAVE_KEY, slot));
      return this.storage !== null;
    } catch (error) {
      console.warn("Could not delete the save", error);
      return false;
    }
  }

  /** Remembers who to continue with next time. */
  setCurrent(slot: number): void {
    this.write(CURRENT_KEY, String(slot));
  }

  private read(key: string): string | null {
    try {
      return this.storage?.getItem(key) ?? null;
    } catch (error) {
      console.warn("Could not read the save", error);
      return null;
    }
  }

  private write(key: string, text: string): boolean {
    if (!this.storage) return false;
    try {
      this.storage.setItem(key, text);
      return true;
    } catch (error) {
      console.warn("Could not write the save", error);
      return false;
    }
  }
}
