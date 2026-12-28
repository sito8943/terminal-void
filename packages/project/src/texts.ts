// Every text a maker can write, with what each language says there now.
import { valueAt } from "./json";
import type { Path } from "./types";

/** Texts and lists of lines, with their places. */
function textsIn(value: unknown, path: Path = []): Path[] {
  if (typeof value === "string" || (Array.isArray(value) && value.every((line) => typeof line === "string"))) return [path];
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([key, inner]) => textsIn(inner, [...path, key]));
}

/**
 * `texts`: by language. `wanted`: the places the game needs, so one that is still missing can be written.
 * `blanksAt(path)`: what the game can fill in there. The order is the one of the files; what is missing goes next to its neighbours.
 */
export function textRows(texts: Record<string, unknown>, wanted: Path[], blanksAt: (path: Path) => unknown) {
  const places = new Map<string, Path>();
  // A wanted place a language already fills with a table ({ name, description }) is in its texts, one by one.
  const isTableIn = (path: Path) => Object.values(texts).some((words) => {
    const value = valueAt(words, path);
    return typeof value === "object" && value !== null && !Array.isArray(value);
  });
  for (const path of [...Object.values(texts).flatMap((words) => textsIn(words)), ...wanted.filter((place) => !isTableIn(place))]) places.set(path.join("\n"), path);
  const paths = [...places.values()];
  // By part, then table, then id; each in the order it first appears.
  const groups = (list: Path[], depth: number): Path[] => {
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
