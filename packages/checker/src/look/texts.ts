import { idsOf, isObj, list, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { nameFor, type GameData } from "@terminal-void/engine";
import { attackNames } from "../game/attacks";
import { blocksOf } from "../game/utils";
import { BY_GENDER, CONTENT, REWARD_WORDS, WEAPON_WORDS } from "./constants";
import type { Field, Subject } from "./types";

const missing = (value: unknown, field: Field): boolean => (field === "text" ? str(value) === undefined : typeof value !== "function");

/** What a row needs in the texts. */
const wordsOf = (game: Obj, table: string, id: string, wanted: Field | Record<string, Field>) =>
  table === "items" && obj(obj(game.items)[id]).type === "weapon" ? WEAPON_WORDS : wanted;

/** The fields of one entry that are not there. */
function fields(where: string, entry: unknown, wanted: Field | Record<string, Field>): Problem[] {
  if (wanted === "named") {
    if (!isObj(entry)) return fields(where, entry, "text");
    const optional: Record<string, Field> = { description: "text", used: "line" };
    return [...fields(`${where}.name`, entry.name, "text"), ...Object.entries(optional).flatMap(([name, field]) => (entry[name] === undefined ? [] : fields(`${where}.${name}`, entry[name], field)))];
  }
  if (typeof wanted === "string") return missing(entry, wanted) ? [error(where, "This text is missing. Add it.")] : [];
  if (!isObj(entry)) return [error(where, `The texts are missing. Add { ${Object.keys(wanted).join(", ")} }.`)];
  return Object.entries(wanted).flatMap(([name, field]) => fields(`${where}.${name}`, entry[name], field));
}

/** The words of a room feature include those of its rewards. */
function rewardWords(where: string, entry: unknown, feature: Obj): Problem[] {
  if (!isObj(entry)) return [];
  return list(feature.rewards).flatMap((reward) => {
    const kind = str(obj(reward).do) ?? "";
    const wanted = REWARD_WORDS[kind];
    return wanted ? fields(`${where}.${kind}`, entry[kind], wanted) : [];
  });
}

/** Each of a feature's `orChecks` has its own option. */
function checkWords(where: string, entry: unknown, feature: Obj): Problem[] {
  if (!isObj(entry)) return [];
  const options = obj(entry.options);
  return list(feature.orChecks).flatMap((check) => (typeof check === "string" ? fields(`${where}.options.${check}`, options[check], "text") : []));
}

/** Skills and spells that call others say what happens when an enemy uses them: that line is needed besides the name and the description. */
const callers = (game: Obj, table: "skills" | "spells"): string[] =>
  rowsOf(game[table])
    .filter(([, s]) => blocksOf(s).some((b) => b.do === "summon"))
    .map(([id]) => id);

const extra = (where: string, table: Obj, ids: string[], what: string): Problem[] =>
  Object.keys(table)
    .filter((id) => !ids.includes(id))
    .map((id) => warning(`${where}.${id}`, `No ${what} has this id, so it is never shown. ${suggestion(id, ids)}`));

/** Names that change with the gender. All optional: without one, the usual name is shown. */
function byGender(game: Obj, where: string, table: Obj): Problem[] {
  return [
    ...extra(where, table, idsOf(game.genders), "gender"),
    ...rowsOf(table).flatMap(([gender, tables]) => [
      ...extra(`${where}.${gender}`, tables, BY_GENDER, "table with names by gender"),
      ...BY_GENDER.flatMap((key) => {
        const names = obj(tables[key]);
        const at = `${where}.${gender}.${key}`;
        return [...Object.keys(names).flatMap((id) => fields(`${at}.${id}`, names[id], "text")), ...extra(at, names, idsOf(game[key]), `row of "${key}"`)];
      }),
    ]),
  ];
}

/** Each of a list's lines is some text. */
const lineProblems = (where: string, lines: unknown): Problem[] => list(lines).flatMap((line, i) => (str(line)?.trim() ? [] : [error(`${where}[${i}]`, "A line is some text, not empty.")]));

/** A quest's optional texts. */
const QUEST_EXTRAS = ["description", "reminder", "done"];

/** A quest needs a name and the lines that offer it (warnings: the app copes without); what else is there has to be text. */
function questWords(game: Obj, where: string, entries: Obj): Problem[] {
  return idsOf(game.quests).flatMap((id) => {
    const entry = obj(entries[id]);
    const at = `${where}.${id}`;
    const { offer } = entry;
    const offered =
      offer === undefined || (Array.isArray(offer) && offer.length === 0)
        ? [warning(`${at}.offer`, "Its giver has nothing to say when offering it. Add \"offer\": [\"...\"].")]
        : !Array.isArray(offer) || offer.some((line) => typeof line !== "string")
          ? [error(`${at}.offer`, "This is a list of lines, said one after the other.")]
          : lineProblems(`${at}.offer`, offer);
    return [
      ...(str(entry.name)?.trim() ? [] : [warning(`${at}.name`, "It has no name. Add one.")]),
      ...offered,
      ...QUEST_EXTRAS.flatMap((key) => (entry[key] === undefined ? [] : fields(`${at}.${key}`, entry[key], "text"))),
      ...rowsOf({ talk: entry.talk }).flatMap(([, talk]) => [
        ...Object.entries(talk).flatMap(([npc, line]) => fields(`${at}.talk.${npc}`, line, "text")),
        ...extra(`${at}.talk`, talk, idsOf(game.npcs), 'row of "npcs"'),
      ]),
    ];
  });
}

/** An NPC has lines to say, and a name of its own or one from the dictionary. Only warnings: the app copes without. */
function npcWords(game: Obj, where: string, entries: Obj): Problem[] {
  return rowsOf(game.npcs).flatMap(([id, npc]) => {
    const entry = obj(entries[id]);
    const at = `${where}.${id}`;
    const lines = list(entry.lines);
    const named = str(entry.name)?.trim() || nameFor(game as unknown as GameData, str(npc.race), str(npc.gender), () => 0) !== undefined;
    return [
      ...(lines.length > 0 ? [] : [warning(`${at}.lines`, "It has nothing to say. Add \"lines\": [\"...\"].")]),
      ...(["lines", "after"] as const).flatMap((key) => (entry[key] === undefined ? [] : lineProblems(`${at}.${key}`, entry[key]))),
      ...(named ? [] : [warning(`${at}.name`, "It has no name, and the dictionary of names has none for its race and gender. Add a name here or in \"names\".")]),
    ];
  });
}

function language(game: Obj, lang: string, words: Obj): Problem[] {
  const content = obj(words.content);
  const parts = ["content", "story", "words"]
    .filter((part) => !isObj(words[part]))
    .map((part) => error(`texts.${lang}.${part}`, `This part of the language is missing. Add it.`));
  const tables = Object.entries(CONTENT).flatMap(([table, wanted]) => {
    const where = `texts.${lang}.content.${table}`;
    const entries = obj(content[table]);
    const found = rowsOf(game[table]);
    const ids = idsOf(game[table]);
    return [
      ...ids.flatMap((id) => fields(`${where}.${id}`, entries[id], wordsOf(game, table, id, wanted))),
      ...(table === "skills" || table === "spells" ? callers(game, table).flatMap((id) => fields(`${where}.${id}.used`, obj(entries[id]).used, "line")) : []),
      ...(table === "features" ? found.flatMap(([id, feature]) => [...rewardWords(`${where}.${id}`, entries[id], feature), ...checkWords(`${where}.${id}`, entries[id], feature)]) : []),
      ...extra(where, entries, ids, `row of "${table}"`),
    ];
  });
  const npcEntries = obj(content.npcs);
  const questEntries = obj(content.quests);
  const named = attackNames(game);
  const attacks = obj(content.attacks);
  const where = `texts.${lang}.content.attacks`;
  return [
    ...parts,
    ...tables,
    ...named.flatMap((name) => fields(`${where}.${name}`, attacks[name], "named")),
    ...extra(where, attacks, named, "enemy's attack"),
    ...npcWords(game, `texts.${lang}.content.npcs`, npcEntries),
    ...extra(`texts.${lang}.content.npcs`, npcEntries, idsOf(game.npcs), 'row of "npcs"'),
    ...questWords(game, `texts.${lang}.content.quests`, questEntries),
    ...extra(`texts.${lang}.content.quests`, questEntries, idsOf(game.quests), 'row of "quests"'),
    ...byGender(game, `texts.${lang}.content.byGender`, obj(content.byGender)),
  ];
}

const places = (path: string[], wanted: Field | Record<string, Field>): string[][] =>
  typeof wanted === "string" ? [path] : Object.keys(wanted).map((name) => [...path, name]);

/** Where each name and line of what is in the game's data goes, in the texts of a language. */
export function wantedTexts(data: unknown): string[][] {
  const game = obj(data);
  return [
    ...Object.entries(CONTENT).flatMap(([table, wanted]) => idsOf(game[table]).flatMap((id) => places(["content", table, id], wordsOf(game, table, id, wanted)))),
    ...idsOf(game.quests).flatMap((id) => ["name", "offer", ...QUEST_EXTRAS].map((key) => ["content", "quests", id, key])),
    ...attackNames(game).map((name) => ["content", "attacks", name]),
    ...callers(game, "skills").map((id) => ["content", "skills", id, "used"]),
    ...callers(game, "spells").map((id) => ["content", "spells", id, "used"]),
    ...rowsOf(game.features).flatMap(([id, feature]) =>
      list(feature.rewards).flatMap((reward) => {
        const kind = str(obj(reward).do) ?? "";
        const wanted = REWARD_WORDS[kind];
        return wanted ? places(["content", "features", id, kind], wanted) : [];
      }),
    ),
    ...rowsOf(game.features).flatMap(([id, feature]) => list(feature.orChecks).flatMap((check) => (typeof check === "string" ? [["content", "features", id, "options", check]] : []))),
  ];
}

/** Every language offered has every name and line, and the default one is among them. */
export function texts({ game, look }: Subject): Problem[] {
  const all = obj(look.texts);
  const fallback = str(look.defaultLang) ?? "";
  const start = isObj(all[fallback]) ? [] : [error("look.defaultLang", `There are no texts for "${fallback}". ${suggestion(fallback, Object.keys(all))}`)];
  return [...start, ...Object.entries(all).flatMap(([lang, value]) => language(game, lang, obj(value)))];
}
