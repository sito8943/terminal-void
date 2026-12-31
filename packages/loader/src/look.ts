import type { GameLook } from "@terminal-void/look";
import { mapValues, obj, type Obj } from "./data";
import { textsFrom } from "./texts";

/** By kind and id, the address of each picture. A picture is found by the name of its file. */
export type PictureFiles = Readonly<Record<"areas" | "enemies" | "races" | "classes" | "items", Readonly<Record<string, string>>>> & Partial<Readonly<Record<"skills" | "spells" | "damageTypes" | "enemyTypes" | "conditions" | "scenarios" | "npcs" | "screens" | "icons", Readonly<Record<string, string>>>>>;

/** For the pictures `look.json` says nothing about. */
const DEFAULTS = { areas: { focus: "50% 50%" }, enemies: { height: 1 }, races: {}, classes: {}, items: {}, skills: {}, spells: {}, damageTypes: {}, enemyTypes: {}, conditions: {}, scenarios: { focus: "50% 50%" }, npcs: {}, screens: { focus: "50% 50%" }, icons: {} } as const;

/** `look`: what look.json holds. `texts`: each file of `texts/`, by language. `data`: each file of `data/`, by name, for the numbers the texts say. `songs`: by id, the address of each file of `songs/`. */
export function lookFrom(look: unknown, texts: Obj, files: PictureFiles, data: Obj, songs: Readonly<Record<string, string>> = {}): GameLook {
  const { pictures, ...rest } = obj(look);
  const table = (kind: keyof PictureFiles) => {
    const said = obj(obj(pictures)[kind]);
    // Kinds added later (skills, spells, damage and enemy types, conditions, scenarios) may be missing from older callers' files.
    const found: Readonly<Record<string, string>> = files[kind] ?? {};
    const ids = [...new Set([...Object.keys(said), ...Object.keys(found)])];
    return Object.fromEntries(ids.map((id) => [id, { src: found[id], ...DEFAULTS[kind], ...obj(said[id]) }]));
  };
  // The checker says what is wrong in it.
  return {
    ...rest,
    songFiles: songs,
    texts: mapValues(texts, (words, lang) => textsFrom(words, data, lang)),
    pictures: { areas: table("areas"), enemies: table("enemies"), races: table("races"), classes: table("classes"), items: table("items"), skills: table("skills"), spells: table("spells"), damageTypes: table("damageTypes"), enemyTypes: table("enemyTypes"), conditions: table("conditions"), scenarios: table("scenarios"), npcs: table("npcs"), screens: table("screens"), icons: table("icons") },
  } as unknown as GameLook;
}
