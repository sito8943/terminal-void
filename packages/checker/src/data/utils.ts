// Reading data that may be broken: whatever isn't what it should be reads as empty.

import type { Obj } from "./types";

export const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
export const obj = (v: unknown): Obj => (isObj(v) ? v : {});
export const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
export const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
export const idsOf = (table: unknown): string[] => Object.keys(obj(table));

/** The rows of a table that are objects. */
export const rowsOf = (table: unknown): [string, Obj][] => Object.entries(obj(table)).filter((row): row is [string, Obj] => isObj(row[1]));

/** Every text of a list, each with its place. */
export const textsOf = (v: unknown, where: string): { where: string; id: unknown }[] => list(v).map((id) => ({ where, id }));
