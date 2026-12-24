import { idsOf, isObj, list, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { BY_GENDER, CONTENT, REWARD_WORDS, WEAPON_WORDS } from "./constants";
import type { Field, Subject } from "./types";

const missing = (value: unknown, field: Field): boolean => (field === "text" ? str(value) === undefined : typeof value !== "function");

/** What a row needs in the texts. */
const wordsOf = (game: Obj, table: string, id: string, wanted: Field | Record<string, Field>) =>
  table === "items" && obj(obj(game.items)[id]).type === "weapon" ? WEAPON_WORDS : wanted;

/** The fields of one entry that are not there. */
function fields(where: string, entry: unknown, wanted: Field | Record<string, Field>): Problem[] {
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

const extra = (where: string, texts: Obj, ids: string[], what: string): Problem[] =>
  Object.keys(texts)
    .filter((id) => !ids.includes(id))
    .map((id) => warning(`${where}.${id}`, `No ${what} has this id, so it is never shown. ${suggestion(id, ids)}`));

/** Names that change with the gender. All optional: without one, the usual name is shown. */
function byGender(game: Obj, where: string, texts: Obj): Problem[] {
  return [
    ...extra(where, texts, idsOf(game.genders), "gender"),
    ...rowsOf(texts).flatMap(([gender, tables]) => [
      ...extra(`${where}.${gender}`, tables, BY_GENDER, "table with names by gender"),
      ...BY_GENDER.flatMap((table) => {
        const names = obj(tables[table]);
        const at = `${where}.${gender}.${table}`;
        return [...Object.keys(names).flatMap((id) => fields(`${at}.${id}`, names[id], "text")), ...extra(at, names, idsOf(game[table]), `row of "${table}"`)];
      }),
    ]),
  ];
}

function language(game: Obj, lang: string, texts: Obj): Problem[] {
  const content = obj(texts.content);
  const parts = ["content", "story", "words"]
    .filter((part) => !isObj(texts[part]))
    .map((part) => error(`texts.${lang}.${part}`, `This part of the language is missing. Add it.`));
  const tables = Object.entries(CONTENT).flatMap(([table, wanted]) => {
    const where = `texts.${lang}.content.${table}`;
    const entries = obj(content[table]);
    const found = rowsOf(game[table]);
    const ids = idsOf(game[table]);
    return [
      ...ids.flatMap((id) => fields(`${where}.${id}`, entries[id], wordsOf(game, table, id, wanted))),
      ...(table === "features" ? found.flatMap(([id, feature]) => rewardWords(`${where}.${id}`, entries[id], feature)) : []),
      ...extra(where, entries, ids, `row of "${table}"`),
    ];
  });
  const summoners = rowsOf(game.enemies).filter(([, e]) => e.summons !== undefined).map(([id]) => id);
  const lines = obj(content.summons);
  const where = `texts.${lang}.content.summons`;
  return [
    ...parts,
    ...tables,
    ...byGender(game, `texts.${lang}.content.byGender`, obj(content.byGender)),
    ...summoners.filter((id) => typeof lines[id] !== "function").map((id) => error(`${where}.${id}`, `"${id}" calls others, so it needs its line. Add it.`)),
    ...extra(where, lines, summoners, "enemy that summons"),
  ];
}

const places = (path: string[], wanted: Field | Record<string, Field>): string[][] =>
  typeof wanted === "string" ? [path] : Object.keys(wanted).map((name) => [...path, name]);

/** Where each name and line of what is in the game's data goes, in the texts of a language. */
export function wantedTexts(data: unknown): string[][] {
  const game = obj(data);
  return [
    ...Object.entries(CONTENT).flatMap(([table, wanted]) => idsOf(game[table]).flatMap((id) => places(["content", table, id], wordsOf(game, table, id, wanted)))),
    ...rowsOf(game.features).flatMap(([id, feature]) =>
      list(feature.rewards).flatMap((reward) => {
        const kind = str(obj(reward).do) ?? "";
        const wanted = REWARD_WORDS[kind];
        return wanted ? places(["content", "features", id, kind], wanted) : [];
      }),
    ),
    ...rowsOf(game.enemies).filter(([, enemy]) => enemy.summons !== undefined).map(([id]) => ["content", "summons", id]),
  ];
}

/** Every language offered has every name and line, and the default one is among them. */
export function texts({ game, look }: Subject): Problem[] {
  const all = obj(look.texts);
  const fallback = str(look.defaultLang) ?? "";
  const start = isObj(all[fallback]) ? [] : [error("look.defaultLang", `There are no texts for "${fallback}". ${suggestion(fallback, Object.keys(all))}`)];
  return [...start, ...Object.entries(all).flatMap(([lang, value]) => language(game, lang, obj(value)))];
}
