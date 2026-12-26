// The app's button labels, by language: what a game's `words.ui.options` writes over. Only relative imports, so the studio can read it.
import { options as en } from "./en/options";
import { options as es } from "./es/options";

export type OptionLabel = keyof typeof en;

export const OPTION_LABELS: Readonly<Record<"en" | "es", Readonly<Record<OptionLabel, string>>>> = { en, es };
