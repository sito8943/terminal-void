import type { Settings } from "@/shared/lib/settings";

export interface SettingsContextValue {
  settings: Settings;
  /** This browser had no settings when the game was opened. */
  isNew: boolean;
  /** Changes some settings and remembers them in this browser. */
  update: (changes: Partial<Settings>) => void;
}
