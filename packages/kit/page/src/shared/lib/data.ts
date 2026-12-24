import { isTable } from "./menus";
import { isSame } from "./texts";
import type { Edit, GameTables, Path } from "./types";

/** The file with a few settings and small tables, not only one table. */
export const GAME = "game";
export const dataFile = (table: string): string => `data/${table}.json`;

/** Whatever isn't a table reads as an empty one: the files may have mistakes, and the checker says them. */
export const tableOf = (value: unknown): Readonly<Record<string, unknown>> => (isTable(value) ? value : {});
export const idsOf = (value: unknown): string[] => Object.keys(tableOf(value));
export const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);
export const textsOf = (value: unknown): readonly string[] => listOf(value).filter((one): one is string => typeof one === "string");
export const valueAt = (value: unknown, path: Path): unknown => path.reduce<unknown>((inner, key) => (Object.hasOwn(tableOf(inner), key) ? tableOf(inner)[key] : undefined), value);

const NO_LIMIT = 99;
/** The last level a hero can have. */
export function maxLevelOf(data: GameTables): number {
  const top = valueAt(data.rules, ["maxLevel"]);
  return typeof top === "number" ? top : NO_LIMIT;
}

/** `null` takes out what is there. */
export function dataEdit(data: GameTables, table: string, path: Path, value: unknown): Edit {
  const edit = { file: dataFile(table), path, value, was: valueAt(data[table], path) ?? null };
  if (value !== null) return edit;
  const keys = idsOf(valueAt(data[table], path.slice(0, -1)));
  const next = keys[keys.indexOf(path.at(-1) ?? "") + 1];
  return next === undefined ? edit : { ...edit, next };
}

export const changesSomething = ({ value, was }: Edit): boolean => !isSame(value, was);

/** An immutable copy with the value at a place changed, or taken out (`null`). */
function withValue(table: unknown, [key = "", ...rest]: Path, value: unknown, following?: string): unknown {
  const { [key]: inner, ...others } = tableOf(table);
  if (rest.length === 0 && value === null) return others;
  const next = rest.length > 0 ? withValue(inner, rest, value, following) : value;
  // In its place: the order is the file's.
  if (isTable(table) && key in table) return { ...table, [key]: next };
  const entries = Object.entries(others);
  const at = rest.length === 0 ? entries.findIndex(([name]) => name === following) : -1;
  entries.splice(at < 0 ? entries.length : at, 0, [key, next]);
  return Object.fromEntries(entries);
}

/** The data with a saved edit in it. */
export function changedData(data: GameTables, { file, path, value, next }: Pick<Edit, "file" | "path" | "value" | "next">): GameTables {
  // A file the game didn't have yet is created by its first edit.
  const table = Object.keys(data).find((name) => dataFile(name) === file) ?? /^data\/([^/]+)\.json$/.exec(file)?.[1];
  return table === undefined ? data : { ...data, [table]: withValue(data[table], path, value, next) };
}
