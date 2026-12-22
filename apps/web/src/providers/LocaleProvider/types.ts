import type { LangCode, Locale } from "../../lang";

export interface LocaleContextValue {
  lang: LangCode;
  /** Active translations. */
  t: Locale;
  /** Language selector UI comes in roadmap step 7 (settings). */
  setLang: (lang: LangCode) => void;
}
