import { useState, type ReactNode } from "react";
import { SettingsManager } from "@/shared/lib/managers";
import type { Settings } from "@/shared/lib/settings";
import { SettingsContext } from "./SettingsContext";
import type { SettingsContextValue } from "./types";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [manager] = useState(() => new SettingsManager());
  const [isNew] = useState(() => manager.isNew());
  const [settings, setSettings] = useState<Settings>(() => manager.load());

  const update = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    manager.save(next);
  };

  const value: SettingsContextValue = { settings, isNew, update };
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
