import { useEffect, useState, type ReactNode } from "react";
import { LOCALES, type LangCode } from "../../lang";
import { LocaleContext } from "./LocaleContext";
import type { LocaleContextValue } from "./types";
import { initialLang } from "./utils";

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<LangCode>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value: LocaleContextValue = { lang, t: LOCALES[lang], setLang };
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
