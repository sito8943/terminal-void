import { LOOK } from "@/shared/lib/game";
import { en } from "./en";
import { es } from "./es";
import { localesOf, offeredLangs } from "./join";
import type { GenericLocale, LangCode, Locale } from "./types";

/** The app's own texts, without the game's. */
export const GENERIC_LOCALES: Record<LangCode, GenericLocale> = { en, es };

export const LOCALES: Record<LangCode, Locale> = localesOf(GENERIC_LOCALES, LOOK);

/** The languages this game offers. */
export const LANGS: readonly LangCode[] = offeredLangs(GENERIC_LOCALES, LOOK);

export { LANG_NAMES } from "./settings";

export const DEFAULT_LANG: LangCode = LOOK.defaultLang;
