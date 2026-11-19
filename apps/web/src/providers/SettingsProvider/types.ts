import type { DiceCategory, Settings } from "../../lib/settings";

export interface SettingsContextValue {
  settings: Settings;
  /** Show or hide one kind of dice detail. The settings screen comes in roadmap step 8. */
  setDiceVisible: (category: DiceCategory, visible: boolean) => void;
}
