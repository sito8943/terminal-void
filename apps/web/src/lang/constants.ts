import { en } from "./en";
import { es } from "./es";
import type { LangCode, Locale } from "./types";

export const LOCALES: Record<LangCode, Locale> = { en, es };

export const DEFAULT_LANG: LangCode = "en";
