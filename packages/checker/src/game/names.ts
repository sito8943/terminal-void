// The dictionary of names for made-up characters: race (or any) → gender (or any) → a list of names.

import { idsOf, isObj, list, str } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";

const ANY = "any";

export function names(game: Record<string, unknown>): Problem[] {
  if (game.names === undefined) return [];
  if (!isObj(game.names)) return [error("names", `This has to be a table by race, like { "elf": { "female": ["Aelin"] }, "any": { "any": ["Robin"] } }.`)];
  const races = [ANY, ...idsOf(game.races)];
  const genders = [ANY, ...idsOf(game.genders)];
  return Object.entries(game.names).flatMap(([race, row]) => {
    const rowWhere = `names.${race}`;
    return [
      ...(races.includes(race) ? [] : [error(rowWhere, `There is no race "${race}". ${suggestion(race, races)}`)]),
      ...(isObj(row)
        ? Object.entries(row).flatMap(([gender, lines]) => {
            const where = `${rowWhere}.${gender}`;
            const known = genders.includes(gender) ? [] : [error(where, `There is no gender "${gender}". ${suggestion(gender, genders)}`)];
            if (!Array.isArray(lines)) return [...known, error(where, `This is a list of names, like ["Aelin", "Mira"].`)];
            const empty = list(lines).flatMap((name, i) => (str(name)?.trim() ? [] : [error(`${where}[${i}]`, `A name is some text, not empty. It is ${JSON.stringify(name)}.`)]));
            const seen = new Set<string>();
            const repeated = list(lines).flatMap((name, i) => {
              const text = str(name)?.trim();
              if (!text) return [];
              if (!seen.has(text)) return (seen.add(text), []);
              return [warning(`${where}[${i}]`, `"${text}" is already in this list.`)];
            });
            return [...known, ...empty, ...repeated];
          })
        : [error(rowWhere, `This has to be a table by gender, like { "female": ["Aelin"], "any": ["Sylas"] }.`)]),
    ];
  });
}
