// The words of the settings screens, by language. Only relative imports, so the studio can read it.
import { settings as en, settingsTitles as enTitles } from "./en/settings";
import { settings as es, settingsTitles as esTitles } from "./es/settings";

export const SETTINGS_TEXTS = { en: { titles: enTitles, settings: en }, es: { titles: esTitles, settings: es } };

/** Each language in its own words. */
export const LANG_NAMES: Readonly<Record<"en" | "es", string>> = { en: "English", es: "Español" };
