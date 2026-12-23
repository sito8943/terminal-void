import type { Message, Name, Names } from "@terminal-void/engine";
import type { DiceVisibility } from "../lib/settings";
import { DEFAULT_LANG, LOCALES } from "./constants";
import { featureTexts } from "./features";
import type { LangCode, Locale } from "./types";

const lookup = (table: Record<string, string>, id: string): string => table[id] ?? id;

/** Translated name of a content ref; plain strings (the hero's name) pass through. Unknown ids show as-is. */
export function resolveName(t: Locale, name: Name): string {
  if (typeof name === "string") return name;
  switch (name.ref) {
    case "enemy":
      return name.number === undefined
        ? lookup(t.content.enemies, name.id)
        : `${lookup(t.content.enemies, name.id)} ${name.number}`;
    case "weapon":
      return lookup(t.content.weapons, name.id);
    case "skill":
      return (t.content.skills as Record<string, { name: string }>)[name.id]?.name ?? name.id;
    case "spell":
      return (t.content.spells as Record<string, { name: string }>)[name.id]?.name ?? name.id;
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
    case "feature":
      return featureTexts(t.content.features, name)?.name ?? name.id;
  }
}

/** One name, or a group of them joined ("Goblin 1 and Wolf"). */
export const resolveNames = (t: Locale, names: Names): string =>
  Array.isArray(names) ? t.ui.lines.list(names.map((n) => resolveName(t, n))) : resolveName(t, names);

/** Engine message → text in the given locale, with the dice details `show` allows ("" if nothing to show). */
export function formatMessage(t: Locale, message: Message, show: DiceVisibility): string {
  const params = Object.fromEntries(
    Object.entries(message.params).map(([k, v]) => [k, typeof v === "number" ? v : resolveNames(t, v as Names)]),
  );
  const render = t.messages[message.key] as (p: typeof params, s: DiceVisibility, raw: object) => string;
  return render(params, show, message.params);
}

/** First supported language in the browser's preferences, else the default. */
export function detectLang(languages: readonly string[]): LangCode {
  for (const tag of languages) {
    const code = tag.slice(0, 2).toLowerCase();
    if (code in LOCALES) return code as LangCode;
  }
  return DEFAULT_LANG;
}
