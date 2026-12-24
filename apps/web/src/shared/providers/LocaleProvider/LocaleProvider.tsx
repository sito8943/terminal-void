import { useEffect, useState, type ReactNode } from "react";
import { LOCALES } from "@/lang";
import { useSettings } from "@/shared/providers/SettingsProvider";
import { LocaleContext } from "./LocaleContext";
import type { LocaleContextValue } from "./types";
import { initialLang } from "./utils";

/** The language chosen in the settings, or the browser's. */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [browserLang] = useState(initialLang);
  const lang = settings.lang ?? browserLang;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value: LocaleContextValue = { lang, t: LOCALES[lang] };
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
