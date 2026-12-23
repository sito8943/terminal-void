import { isObj, type Obj } from "../data";
import { error } from "../report";
import type { Problem } from "../types";
import { TABLES } from "./constants";

/** Every table is there, its rows are what they should be, and each row's `id` is its key. */
export function tables(game: Obj): Problem[] {
  const optional = Object.entries(TABLES).filter(([, table]) => table.optional).map(([name]) => name);
  const missing = Object.entries({ rules: game.rules, ...Object.fromEntries(Object.keys(TABLES).map((name) => [name, game[name]])) })
    .filter(([name, table]) => !isObj(table) && !(table === undefined && optional.includes(name)))
    .map(([name]) => error(name, `The game has no "${name}". Add it, even if it is empty ({}).`));
  const rows = Object.entries(TABLES).flatMap(([name, { noun, row, hasId }]) =>
    Object.entries(isObj(game[name]) ? game[name] : {}).flatMap(([key, value]) => {
      const where = `${name}.${key}`;
      if (row === "object" ? !isObj(value) : typeof value !== row) return [error(where, `This ${noun} must be ${row === "object" ? "an object" : `a ${row}`}.`)];
      if (!hasId || !isObj(value) || value.id === key) return [];
      return [error(`${where}.id`, `The id is "${String(value.id)}" but the key is "${key}". Make both the same.`)];
    }),
  );
  return [...missing, ...rows];
}
