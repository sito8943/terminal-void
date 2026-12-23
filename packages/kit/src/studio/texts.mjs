// Every text a maker can write, with what each language says there now.
import { valueAt } from "./json.mjs";

/** Texts and lists of lines, with their places. */
function textsIn(value, path = []) {
  if (typeof value === "string" || (Array.isArray(value) && value.every((line) => typeof line === "string"))) return [path];
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([key, inner]) => textsIn(inner, [...path, key]));
}

/**
 * `texts`: by language. `wanted`: the places the game needs, so one that is still missing can be written.
 * `blanksAt(path)`: what the game can fill in there. The order is the one of the files; what is missing goes next to its neighbours.
 */
export function textRows(texts, wanted, blanksAt) {
  const places = new Map();
  for (const path of [...Object.values(texts).flatMap((words) => textsIn(words)), ...wanted]) places.set(path.join("\n"), path);
  const paths = [...places.values()];
  // By part, then table, then id; each in the order it first appears.
  const groups = (list, depth) => {
    if (list.length < 2 || depth > 3) return list;
    const byKey = Map.groupBy(list, (path) => path[depth]);
    return [...byKey.values()].flatMap((group) => groups(group, depth + 1));
  };
  return groups(paths, 0).map((path) => ({
    path,
    blanks: blanksAt(path),
    values: Object.fromEntries(Object.entries(texts).map(([lang, words]) => [lang, valueAt(words, path) ?? null])),
  }));
}
