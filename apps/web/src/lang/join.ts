// A language as the views use it: the app's own texts plus the game's.

import type { GameLanguages, GameTexts } from "@terminal-void/look";
import type { GenericLocale, LangCode, Locale } from "./types";

export const joinLocale = ({ ui, feedback, messages }: GenericLocale, { content, story, words }: GameTexts): Locale => ({
  content,
  messages: { ...messages, ...story },
  feedback: { ...feedback, ...words.feedback },
  ui: {
    ...ui,
    titles: { ...ui.titles, ...words.ui.titles },
    settings: {
      ...ui.settings,
      firstSpeed: { ...ui.settings.firstSpeed, ...words.ui.settings.firstSpeed },
      kinds: { ...ui.settings.kinds, ...words.ui.settings.kinds },
    },
    update: { ...ui.update, ...words.ui.update },
    terminal: { ...ui.terminal, ...words.ui.terminal },
    lines: { ...ui.lines, ...words.ui.lines },
    options: { ...ui.options, ...words.ui.options },
  },
});

/** The languages both the app and the game have, in the app's order. */
export const offeredLangs = (generic: Record<LangCode, GenericLocale>, { texts }: GameLanguages): LangCode[] =>
  (Object.keys(generic) as LangCode[]).filter((lang) => texts[lang]);

/** One locale per language of the app. A language the game doesn't offer reads as its default one. */
export function localesOf(generic: Record<LangCode, GenericLocale>, { texts, defaultLang }: GameLanguages): Record<LangCode, Locale> {
  const fallback = texts[defaultLang];
  if (!fallback) throw new Error(`The game has no texts for its default language: ${defaultLang}`);
  const locale = (lang: LangCode): Locale => {
    const own = texts[lang];
    return own ? joinLocale(generic[lang], own) : joinLocale(generic[defaultLang], fallback);
  };
  return { en: locale("en"), es: locale("es") };
}
