import type { DiceCategory, Settings } from "../../lib/settings";

export interface SettingsContextValue {
  settings: Settings;
  /** Show or hide one kind of dice detail. The settings screen comes in roadmap step 7. */
  setDiceVisible: (category: DiceCategory, visible: boolean) => void;
}
