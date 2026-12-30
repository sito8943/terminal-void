import { CONDITION_TURNS, DEFAULT_ADVANTAGE, DEFAULT_DAMAGE } from "@terminal-void/engine";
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
  { at: ["content", "attacks", "*", "used"], blanks: ["enemy", "target", "damage"], byName: true },
  // A condition's own battle lines: "{target} catches fire!".
  ...["gain", "resist", "stays", "end"].map((line) => ({ at: ["content", "conditions", "*", line], blanks: ["target"], byName: true as const })),
  { at: ["content", "conditions", "*", "hurts"], blanks: ["target", "damage"], byName: true },
  { at: ["words", "ui", "settings", "firstSpeed", "sample"], blanks: ["speed"] },
  { at: ["words", "feedback", "updated"], blanks: [] },
  ...Object.entries(STORY_BLANKS).map(([key, blanks]) => ({ at: ["story", key], blanks, byName: true as const })),
];

/** How many a list of the data names; nothing if it isn't there. */
const sizeOf = (list: unknown): number | undefined => (Array.isArray(list) ? list.length : undefined);

/** A share of the data (0.5) as the percent a text says (50). */
const percentOf = (share: unknown): number | undefined => (typeof share === "number" ? Number((share * 100).toFixed(1)) : undefined);

const effectsOf = (effects: unknown): Obj[] => (Array.isArray(effects) ? effects : []).map(obj);

/** The numbers any effect can have, of a skill or a spell. `first`: the first effect that has a field gives it. */
function effectNumbers(effects: unknown) {
  const all = effectsOf(effects);
  const first = (key: string) => all.map((effect) => effect[key]).find(isNumber);
  return { first, hits: first("hits"), targets: first("maxTargets"), drain: percentOf(first("share")), summons: sizeOf(all.find((effect) => effect.do === "summon")?.enemies) };
}

/** The numbers of a spell that its description can say. Its dice depend on the hero, so the app fills `{dice}`. */
function spellNumbers({ cost, effects }: Obj): Obj {
  const { first, ...numbers } = effectNumbers(effects);
  return { ...numbers, cost, ac: first("ac"), extra: effectsOf(effects).find((effect) => effect.do === "mark")?.dice };
}

/** What a language says of the rolls, for the descriptions. */
interface Said {
  /** Stats by their short names, as a choice: "STR or DEX". */
  anyOf: (stats: readonly string[]) => string;
  /** What each one means, from `words.rolls`; missing if the language doesn't say. */
  advantage?: unknown;
  disadvantage?: unknown;
}

/** For who only asks which blanks there are: every one, as its own name. */
const ANY_LANGUAGE: Said = { anyOf: (stats) => stats.join("/"), advantage: "advantage", disadvantage: "disadvantage" };

/** "a, b or c" in this language. A file of `texts/` named like no language gets "a/b/c". */
function choice(lang: string, names: readonly string[]): string {
  try {
    return new Intl.ListFormat(lang, { type: "disjunction" }).format(names);
  } catch {
    return names.join("/");
  }
}

function saidIn(texts: unknown, lang: string, data: Obj = {}): Said {
  const { content, words } = obj(texts);
  const stats = obj(obj(content).stats);
  const { advantage, disadvantage } = obj(mapValues(obj(obj(words).rolls), (text) => (typeof text === "string" ? fill(text, numbersOnly(advantageNumbers(data))) : text)));
  const shortOf = (id: string): string => {
    const { short } = rowOf({ stats }, "stats", id);
    return typeof short === "string" ? short : id;
  };
  return { anyOf: (ids) => choice(lang, ids.map(shortOf)), advantage, disadvantage };
}

const isText = (value: unknown): value is string => typeof value === "string";

/** The numbers of a skill and of its effects, and its saves. */
function skillNumbers({ effects, uses, spends, below }: Obj, { anyOf, advantage, disadvantage }: Said): Obj {
  const { first, ...numbers } = effectNumbers(effects);
  const all = effectsOf(effects);
  const saves = [all.map(({ save }) => save).find((save) => save !== undefined)].flat().filter(isText);
  return {
    ...numbers,
    // Unarmed strikes roll their `damage`.
    dice: first("dice") ?? first("damage"),
    // The d20 it is about: the lowest critical hit, or what a lower one counts as.
    roll: first("critFrom") ?? first("atLeast"),
    target: first("target"),
    count: first("count") ?? first("perAction"),
    takes: percentOf(first("takes")),
    every: first("moreDieEvery"),
    // Only a plain number: one that grows depends on the hero.
    uses: typeof uses === "number" ? uses : undefined,
    perLevel: first("perLevel") ?? obj(uses).perLevel,
    upTo: percentOf(first("upTo")),
    spends,
    base: first("base"),
    below: percentOf(below),
    saves: saves.length > 0 ? anyOf(saves) : undefined,
    advantage,
    disadvantage,
  };
}

/** What advantage rolls ("3d20") or adds: the engine's own rule if the rules don't say. A game has one of the two. */
function advantageNumbers(data: Obj): Obj {
  const { dice, bonus } = obj(obj(data.rules).advantage ?? DEFAULT_ADVANTAGE);
  return { dice: typeof dice === "number" ? `${dice}d20` : undefined, bonus };
}

/** How many times the damage takes what is weak to it: the engine's own number if the rules don't say. */
const weakTimes = (data: Obj): unknown => (obj(data.rules).damage === undefined ? DEFAULT_DAMAGE : obj(obj(data.rules).damage)).weak;

/** `weak` is only for the items that do damage. */
const itemNumbers = (item: Obj, data: Obj): Obj => ({ hp: obj(item.effect).hp, mp: obj(item.effect).mp, damage: item.damage, weak: item.damage === undefined ? undefined : weakTimes(data) });

/** How many of its turns a condition lasts at most (its own `turns`, else the engine's limit for one a save ends), and the dice it hurts with. */
function conditionNumbers({ ends, hurts, spellDc }: Obj): Obj {
  const all = Array.isArray(ends) ? ends : [];
  const turns = all.flatMap((end) => (isObj(end) && typeof end.turns === "number" ? [end.turns] : []));
  const dice = obj(hurts).dice;
  return { turns: turns.length > 0 ? Math.min(...turns) : all.includes("save") ? CONDITION_TURNS : undefined, dice: typeof dice === "string" ? dice : undefined, spellDc };
}

/** The game has one line for its reactions: it says the cost of the first reaction spell. */
const reactionNumbers = (data: Obj): Obj => ({ cost: Object.values(obj(data.spells)).map(obj).find(({ reaction }) => reaction === true)?.cost });

/** Lines that say numbers of `data/`, by place: they are filled when the game loads, so they can't disagree with the rules. */
const NUMBERS: readonly { at: readonly string[]; blanks: readonly string[]; from: (data: Obj, id: string, said: Said) => Obj }[] = [
  { at: ["content", "spells", "*", "description"], blanks: ["hits", "targets", "cost", "ac", "summons", "drain", "extra"], from: (data, id) => spellNumbers(rowOf(data, "spells", id)) },
  { at: ["content", "skills", "*", "description"], blanks: ["dice", "roll", "target", "count", "hp", "summons", "takes", "every", "uses", "perLevel", "upTo", "spends", "base", "below", "saves", "hits", "targets", "drain", "advantage", "disadvantage"], from: (data, id, said) => skillNumbers(rowOf(data, "skills", id), said) },
  { at: ["content", "items", "*", "description"], blanks: ["hp", "mp", "damage", "weak"], from: (data, id) => itemNumbers(rowOf(data, "items", id), data) },
  { at: ["content", "conditions", "*", "description"], blanks: ["turns", "dice", "spellDc"], from: (data, id) => conditionNumbers(rowOf(data, "conditions", id)) },
  { at: ["words", "ui", "lines", "reactionsDetail"], blanks: ["cost"], from: reactionNumbers },
  { at: ["words", "rolls", "*"], blanks: ["dice", "bonus"], from: advantageNumbers },
];

/** Written in the files as a number or as dice ("2d4+2"). */
const isNumber = (value: unknown): value is number | string => typeof value === "number" || typeof value === "string";

function rowOf(data: Obj, table: string, id: string): Obj {
  const rows = obj(data[table]);
  return Object.hasOwn(rows, id) ? obj(rows[id]) : {};
}

const isAt = (path: readonly string[], at: readonly string[]): boolean => at.length === path.length && at.every((key, i) => key === "*" || key === path[i]);

const numbersOnly = (values: Obj): Obj => Object.fromEntries(Object.entries(values).filter(([, value]) => isNumber(value)));

/** The numbers this line can say, without those its thing doesn't have. */
function numbersAt(path: readonly string[], data: Obj, said: Said): Obj {
  const line = NUMBERS.find(({ at }) => isAt(path, at));
  return line ? numbersOnly(line.from(data, path[2] ?? "", said)) : {};
}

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
function changeAt(value: unknown, [key, ...rest]: readonly string[], change: (inner: unknown, path: readonly string[]) => unknown, path: readonly string[] = []): unknown {
  if (key === undefined) return change(value, path);
  if (!isObj(value)) return value;
  if (key === "*") return mapValues(value, (inner, id) => changeAt(inner, rest, change, [...path, id]));
  return Object.hasOwn(value, key) ? { ...value, [key]: changeAt(value[key], rest, change, [...path, key]) } : value;
}

/** The texts of one language, with the numbers of `data` (what each file of `data/` holds) and each line that has other blanks as the function the app calls. `lang`: its code. */
export function textsFrom(texts: unknown, data: Obj, lang = "en"): unknown {
  const words = saidIn(texts, lang, data);
  const said = NUMBERS.reduce((all, { at }) => changeAt(all, at, (text, path) => (typeof text === "string" ? fill(text, numbersAt(path, data, words)) : text)), texts);
  const lines = LINES.reduce(
    (all, { at, blanks, byName }) =>
      changeAt(all, at, (text) => {
        if (typeof text !== "string") return text;
        return byName ? (values: Obj) => fill(text, obj(values)) : (...values: unknown[]) => fill(text, Object.fromEntries(blanks.map((name, i) => [name, values[i]])));
      }),
    said,
  );
  return changeAt(lines, STEPS, (steps) => {
    if (!Array.isArray(steps)) return steps;
    return (hero: string | null) => steps.filter((step: unknown): step is string => typeof step === "string" && (hero !== null || !names(step).includes("hero"))).map((step) => fill(step, { hero }));
  });
}

/** What the numbers this line can say are now, by blank: `{ turns: 3 }`. The maker sees them beside the text. */
export const blankValuesAt = (path: readonly string[], data: Obj, said: Said = ANY_LANGUAGE): Obj => numbersAt(path, data, said);

/**
 * What the game can fill in at this place of the texts. Without `data`, also the numbers that its thing may not have.
 * `said`: what one language says of the rolls, to leave out what it doesn't say.
 */
export function blanksAt(path: readonly string[], data?: Obj, said: Said = ANY_LANGUAGE): readonly string[] {
  if (STEPS.every((key, i) => path[i] === key)) return ["hero"];
  const numbers = data ? Object.keys(numbersAt(path, data, said)) : (NUMBERS.find(({ at }) => isAt(path, at))?.blanks ?? []);
  return [...(LINES.find(({ at }) => isAt(path, at))?.blanks ?? []), ...numbers];
}

export interface WrongBlank {
  where: string;
  blank: string;
  /** The ones that can be there. */
  known: readonly string[];
}

/** Blanks that nothing fills, so players would read them as they are written. Without `data` (it can't be read), any number is right. */
export function wrongBlanks(texts: unknown, data?: Obj): WrongBlank[] {
  const found: WrongBlank[] = [];
  const said = saidIn(texts, "en");
  const look = (value: unknown, path: readonly string[]): void => {
    if (typeof value === "string") {
      const known = blanksAt(path, data, said);
      for (const blank of names(value)) if (!known.includes(blank)) found.push({ where: path.join("."), blank, known });
    } else if (typeof value === "object" && value !== null) {
      for (const [key, inner] of Object.entries(value)) look(inner, [...path, key]);
    }
  };
  look(texts, []);
  return found;
}
