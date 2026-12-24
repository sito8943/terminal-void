import { ID_PATTERN } from "./constants";
import type { Rename } from "./types";

export function checkId(id: string): string {
  if (!ID_PATTERN.test(id)) throw new Error(`"${id}" can't be the id of a game: use lowercase letters, numbers and hyphens, like "glass-hill".`);
  return id;
}

/** "glass-hill" → "Glass Hill". */
export const nameFromId = (id: string): string =>
  id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

/** Quotes and line breaks would need special writing in the game's files. */
export function checkName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || /["\\\r\n]/.test(trimmed)) throw new Error('The name needs some text, without " or \\.');
  return trimmed;
}

/** Only the value changes, so the file keeps its shape. */
const replaced = (json: string, pattern: RegExp, value: string, file: string): string => {
  if (!pattern.test(json)) throw new Error(`The starter's ${file} has changed: ${pattern} is not there`);
  return json.replace(pattern, (_, before: string) => `${before}${JSON.stringify(value)}`);
};

const greeting =
  (words: string): Rename =>
  (json, { name }, file) => replaced(json, /("titles": \{ "title": )"[^"]*"/, `${words} ${name}`, file);

/** The starter's files that say its name, with the new game's. The SRD attribution and the story are never touched. */
export const RENAMES: Record<string, Rename> = {
  "look.json": (json, { id, name }, file) =>
    (
      [
        ["id", id],
        ["name", name],
        ["shortName", name],
      ] as const
    ).reduce((next, [key, value]) => replaced(next, new RegExp(`^(  "${key}": )"[^"]*"`, "m"), value, file), json),
  // Only for the heroes people saved in the starter before its ids changed.
  "data/game.json": (json) => json.replace(/,\n  "renamed(Enemies|Rooms)": \{[^}]*\}/g, ""),
  "texts/en.json": greeting("Welcome to"),
  "texts/es.json": greeting("Te damos la bienvenida a"),
};
