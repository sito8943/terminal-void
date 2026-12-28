import { dataEdit, idsOf, textsOf, valueAt } from "./data";
import type { Edit, GameTables } from "./types";

/** The file of the dictionary: data/names.json. */
const TABLE = "names";
/** The row and the list for everyone. */
export const ANY = "any";

/** The names of a race (or `any`) for a gender (or `any`). */
export const namesOf = (data: GameTables, race: string, gender: string): readonly string[] => textsOf(valueAt(data[TABLE], [race, gender]));

/** The races that have a row: the game's, "any" first, and the ones only the names know (so they can be taken out). */
export const racesWithNames = (data: GameTables): string[] => [...new Set([ANY, ...idsOf(data.races), ...idsOf(data[TABLE])])];

/** The genders that have a list: the game's, "any" last, and the ones only this race's row knows. */
export const gendersWithNames = (data: GameTables, race: string): string[] => [...new Set([...idsOf(data.genders), ANY, ...idsOf(valueAt(data[TABLE], [race]))])];

/** This list replaces the race's names for the gender. An empty list is taken out, and a race left with none goes too: the file stays clean. */
export function setNames(data: GameTables, race: string, gender: string, names: readonly string[]): Edit[] {
  if (names.length > 0) return [dataEdit(data, TABLE, [race, gender], names)];
  const others = idsOf(valueAt(data[TABLE], [race])).filter((id) => id !== gender);
  return [dataEdit(data, TABLE, others.length > 0 ? [race, gender] : [race], null)];
}

/** One more name at the end of the list. Nothing for an empty one or one the list has. */
export function addName(data: GameTables, race: string, gender: string, written: string): Edit[] {
  const name = written.trim();
  const own = namesOf(data, race, gender);
  return name === "" || own.includes(name) ? [] : setNames(data, race, gender, [...own, name]);
}

/** The list without the name at this place. */
export const removeName = (data: GameTables, race: string, gender: string, index: number): Edit[] =>
  setNames(data, race, gender, namesOf(data, race, gender).filter((_, at) => at !== index));
