import { DEFAULT_LANG, detectLang, type LangCode } from "../../lang";

/** Browser language, or the default outside a browser (SSR, tests). */
export function initialLang(): LangCode {
  return typeof navigator === "undefined" ? DEFAULT_LANG : detectLang(navigator.languages ?? [navigator.language]);
}
