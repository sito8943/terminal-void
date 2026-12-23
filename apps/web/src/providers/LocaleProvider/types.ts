import type { LangCode, Locale } from "../../lang";

export interface LocaleContextValue {
  lang: LangCode;
  /** Active translations. */
  t: Locale;
}
