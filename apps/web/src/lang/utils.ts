import type { Message, Name } from "@terminal-void/engine";
import type { DiceVisibility } from "../lib/settings";
import { DEFAULT_LANG, LOCALES } from "./constants";
import type { LangCode, Locale } from "./types";

const lookup = (table: Record<string, string>, id: string): string => table[id] ?? id;

/** Translated name of a content ref; plain strings (the hero's name) pass through. Unknown ids show as-is. */
export function resolveName(t: Locale, name: Name): string {
  if (typeof name === "string") return name;
  switch (name.ref) {
    case "enemy":
      return lookup(t.content.enemies, name.id);
    case "weapon":
      return lookup(t.content.weapons, name.id);
    case "class":
      return lookup(t.content.classes, name.id);
    case "item":
      return (t.content.items as Record<string, { name: string }>)[name.id]?.name ?? name.id;
    case "room":
      return (t.content.rooms as Record<string, { name: string }>)[name.id]?.name ?? name.id;
    case "area":
      return lookup(t.content.areas, name.id);
    case "scenario":
      return lookup(t.content.scenarios, name.id);
  }
}

/** Engine message → text in the given locale, with the dice details `show` allows ("" if nothing to show). */
export function formatMessage(t: Locale, message: Message, show: DiceVisibility): string {
  const params = Object.fromEntries(
    Object.entries(message.params).map(([k, v]) => [k, typeof v === "number" ? v : resolveName(t, v as Name)]),
  );
  const render = t.messages[message.key] as (p: typeof params, s: DiceVisibility) => string;
  return render(params, show);
}

/** First supported language in the browser's preferences, else the default. */
export function detectLang(languages: readonly string[]): LangCode {
  for (const tag of languages) {
    const code = tag.slice(0, 2).toLowerCase();
    if (code in LOCALES) return code as LangCode;
  }
  return DEFAULT_LANG;
}
