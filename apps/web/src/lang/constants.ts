import { en } from "./en";
import { es } from "./es";
import type { LangCode, Locale } from "./types";

export const LOCALES: Record<LangCode, Locale> = { en, es };

/** Each language in its own words. */
export const LANG_NAMES: Record<LangCode, string> = { en: "English", es: "Español" };

export const DEFAULT_LANG: LangCode = "en";
