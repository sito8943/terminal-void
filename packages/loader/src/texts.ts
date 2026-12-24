import type { StoryKey } from "@terminal-void/look";
import { isObj, mapValues, obj, type Obj } from "./data";

/** The blanks each line of the story can use. */
const STORY_BLANKS: Readonly<Record<StoryKey, readonly string[]>> = {
  "game.waiting": [],
  "explore.surprise.1": [],
  "explore.battle.1": [],
  "explore.battle.2": [],
  "explore.treasure.1": [],
  "explore.treasure.2": [],
  "explore.nothing.1": [],
  "explore.nothing.2": [],
  "explore.nothing.3": [],
  "boss.intro.1": [],
  "boss.intro.2": [],
  "boss.appears": ["enemy"],
  "boss.loot": ["weapon"],
  "boss.ending.1": [],
  "boss.ending.2": [],
  "boss.ending.3": ["hero"],
  "boss.title": [],
  "boss.after": [],
  "camp.made": [],
};

export const STORY_KEYS: readonly string[] = Object.keys(STORY_BLANKS);

/** Lines with blanks outside the story, by place: `*` is any id. The blanks go in the order the app fills them. */
const LINES: readonly { at: readonly string[]; blanks: readonly string[]; byName?: true }[] = [
  { at: ["content", "spells", "*", "description"], blanks: ["dice"] },
  { at: ["content", "features", "*", "detail"], blanks: ["percent", "hp", "mana"], byName: true },
  { at: ["content", "features", "*", "fail"], blanks: ["damage"] },
  { at: ["content", "features", "*", "loot", "gold"], blanks: ["gold", "total"] },
  { at: ["content", "features", "*", "loot", "item"], blanks: ["item"] },
  { at: ["content", "features", "*", "mana", "gained"], blanks: ["mp"] },
  { at: ["content", "features", "*", "xp", "gained"], blanks: ["xp"] },
  { at: ["content", "spells", "*", "used"], blanks: ["enemy", "skill", "enemies"], byName: true },
  { at: ["content", "skills", "*", "used"], blanks: ["enemy", "skill", "enemies"], byName: true },
  { at: ["words", "ui", "settings", "firstSpeed", "sample"], blanks: ["speed"] },
  { at: ["words", "feedback", "updated"], blanks: [] },
  ...Object.entries(STORY_BLANKS).map(([key, blanks]) => ({ at: ["story", key], blanks, byName: true as const })),
];

/** The reboot sequence of a new version. A step that names the hero is left out while there is none. */
const STEPS = ["words", "ui", "update", "steps"] as const;

/** `{name}` is a blank; `{name ? this : that}` chooses, by whether it is there. */
const BLANK = /\{\s*(\w+)\s*(?:\?([^{}:]*):([^{}]*))?\}/g;

const fill = (text: string, values: Obj): string =>
  text.replace(BLANK, (whole, name: string, yes?: string, no?: string) =>
    !Object.hasOwn(values, name) ? whole : yes === undefined ? String(values[name]) : (values[name] ? yes : (no ?? "")).trim(),
  );

const names = (text: string): string[] => [...text.matchAll(BLANK)].map((found) => found[1] ?? "");

/** The object with the value at this place changed; places that aren't there stay so. */
function changeAt(value: unknown, [key, ...rest]: readonly string[], change: (inner: unknown) => unknown): unknown {
  if (key === undefined) return change(value);
  if (!isObj(value)) return value;
  if (key === "*") return mapValues(value, (inner) => changeAt(inner, rest, change));
  return Object.hasOwn(value, key) ? { ...value, [key]: changeAt(value[key], rest, change) } : value;
}

/** The texts of one language, with each line that has blanks as the function the app calls. */
export function textsFrom(texts: unknown): unknown {
  const lines = LINES.reduce(
    (all, { at, blanks, byName }) =>
      changeAt(all, at, (text) => {
        if (typeof text !== "string") return text;
        return byName ? (values: Obj) => fill(text, obj(values)) : (...values: unknown[]) => fill(text, Object.fromEntries(blanks.map((name, i) => [name, values[i]])));
      }),
    texts,
  );
  return changeAt(lines, STEPS, (steps) => {
    if (!Array.isArray(steps)) return steps;
    return (hero: string | null) => steps.filter((step: unknown): step is string => typeof step === "string" && (hero !== null || !names(step).includes("hero"))).map((step) => fill(step, { hero }));
  });
}

/** What the game can fill in at this place of the texts. */
export function blanksAt(path: readonly string[]): readonly string[] {
  if (STEPS.every((key, i) => path[i] === key)) return ["hero"];
  return LINES.find(({ at }) => at.length === path.length && at.every((key, i) => key === "*" || key === path[i]))?.blanks ?? [];
}

export interface WrongBlank {
  where: string;
  blank: string;
  /** The ones that can be there. */
  known: readonly string[];
}

/** Blanks that nothing fills, so players would read them as they are written. */
export function wrongBlanks(texts: unknown): WrongBlank[] {
  const found: WrongBlank[] = [];
  const look = (value: unknown, path: readonly string[]): void => {
    if (typeof value === "string") {
      const known = blanksAt(path);
      for (const blank of names(value)) if (!known.includes(blank)) found.push({ where: path.join("."), blank, known });
    } else if (typeof value === "object" && value !== null) {
      for (const [key, inner] of Object.entries(value)) look(inner, [...path, key]);
    }
  };
  look(texts, []);
  return found;
}
