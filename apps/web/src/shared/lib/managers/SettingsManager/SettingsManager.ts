import { parseSettings, type Settings } from "@/shared/lib/settings";
import { safeLocalStorage } from "@/shared/lib/managers/SaveManager/utils";
import { SETTINGS_KEY } from "./constants";

/** Persists player preferences in browser storage (separate from the save game). */
export class SettingsManager {
  private readonly key: string;
  private readonly storage: Storage | null;

  constructor(key: string = SETTINGS_KEY, storage: Storage | null = safeLocalStorage()) {
    this.key = key;
    this.storage = storage;
  }

  /** Nothing was ever saved here. */
  isNew(): boolean {
    try {
      return this.storage?.getItem(this.key) == null;
    } catch (error) {
      console.warn("Could not read the settings", error);
      return true;
    }
  }

  load(): Settings {
    try {
      return parseSettings(this.storage?.getItem(this.key));
    } catch (error) {
      console.warn("Could not read the settings", error);
      return parseSettings(null);
    }
  }

  save(settings: Settings): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify(settings));
    } catch (error) {
      // storage blocked: settings just won't persist
      console.warn("Could not save the settings", error);
    }
  }
}
