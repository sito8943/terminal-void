import { useState, type ReactNode } from "react";
import { SettingsManager } from "../../lib/managers";
import type { DiceCategory, Settings } from "../../lib/settings";
import { SettingsContext } from "./SettingsContext";
import type { SettingsContextValue } from "./types";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [manager] = useState(() => new SettingsManager());
  const [settings, setSettings] = useState<Settings>(() => manager.load());

  const setDiceVisible = (category: DiceCategory, visible: boolean) => {
    const next = { ...settings, dice: { ...settings.dice, [category]: visible } };
    setSettings(next);
    manager.save(next);
  };

  const value: SettingsContextValue = { settings, setDiceVisible };
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
