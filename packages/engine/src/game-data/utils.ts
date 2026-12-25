import type { Bound, ContentTables, GameData, GameFunction, TableName, Tables } from "./types";

/** The row with this id, or undefined. Ignores what objects inherit ("toString"). */
export const entryOf = <T>(table: Readonly<Record<string, T>>, id: string): T | undefined =>
  Object.hasOwn(table, id) ? table[id] : undefined;

/** Hero level at which this class learns a skill or spell, or undefined if it never does. */
export const learnLevel = (move: { classes?: Readonly<Record<string, number>> }, classId: string): number | undefined => entryOf(move.classes ?? {}, classId);

/** The row with this id in one of the game's tables. Throws for an unknown id: check data from outside with entryOf first. */
export function lookup<K extends TableName>(game: GameData, table: K, id: string): Tables[K] {
  const tables: ContentTables = game;
  const rows: Readonly<Record<string, Tables[K]>> = tables[table];
  const row = entryOf(rows, id);
  if (row === undefined) throw new Error(`Unknown id "${id}" in the game's "${table}" table`);
  return row;
}

/** The same functions with the game already given. */
export function bindGame<F extends Record<string, GameFunction>>(game: GameData, functions: F): Bound<F> {
  const bound = Object.entries(functions).map(([name, fn]) => [name, (...args: never[]) => fn(game, ...args)]);
  return Object.fromEntries(bound) as Bound<F>;
}
