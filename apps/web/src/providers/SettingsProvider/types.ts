import type { Settings } from "../../lib/settings";

export interface SettingsContextValue {
  settings: Settings;
  /** Changes some settings and remembers them in this browser. */
  update: (changes: Partial<Settings>) => void;
}
