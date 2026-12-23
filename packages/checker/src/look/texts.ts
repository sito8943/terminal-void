import { idsOf, isObj, list, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { CONTENT, REWARD_WORDS } from "./constants";
import type { Field, Subject } from "./types";

const missing = (value: unknown, field: Field): boolean => (field === "text" ? str(value) === undefined : typeof value !== "function");

/** The fields of one entry that are not there. */
function fields(where: string, entry: unknown, wanted: Field | Record<string, Field>): Problem[] {
  if (typeof wanted === "string") return missing(entry, wanted) ? [error(where, `This ${wanted === "text" ? "text" : "line (a function)"} is missing. Add it.`)] : [];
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
      ...ids.flatMap((id) => fields(`${where}.${id}`, entries[id], wanted)),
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
    ...summoners.filter((id) => typeof lines[id] !== "function").map((id) => error(`${where}.${id}`, `"${id}" calls others, so it needs its line (a function). Add it.`)),
    ...extra(where, lines, summoners, "enemy that summons"),
  ];
}

/** Every language offered has every name and line, and the default one is among them. */
export function texts({ game, look }: Subject): Problem[] {
  const all = obj(look.texts);
  const fallback = str(look.defaultLang) ?? "";
  const start = isObj(all[fallback]) ? [] : [error("look.defaultLang", `There are no texts for "${fallback}". ${suggestion(fallback, Object.keys(all))}`)];
  return [...start, ...Object.entries(all).flatMap(([lang, value]) => language(game, lang, obj(value)))];
}
