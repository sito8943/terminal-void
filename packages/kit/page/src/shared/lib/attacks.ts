// The names of enemies' attacks: keys of `content.attacks` in the texts, shared by every enemy that bites or shoots.

import { tableOf } from "./data";
import { idFrom } from "./ids";
import { nameIn, nameRowAt, textsFile, withoutWords } from "./texts";
import type { Edit, EnemyData, GameTables, TextRow } from "./types";

/** The ids the texts have a name for. */
export const attackIds = (texts: readonly TextRow[]): string[] => [
  ...new Set(texts.filter(({ path }) => path.length >= 3 && path[0] === "content" && path[1] === "attacks").map(({ path }) => String(path[2]))),
];

/** How many attacks of all enemies have this name. */
const usesOf = (data: GameTables, name: string): number =>
  Object.values(tableOf(data.enemies)).flatMap((enemy) => {
    const { attack } = enemy as EnemyData;
    return [attack?.name, ...(attack?.or ?? []).map((one) => one.name)];
  }).filter((one) => one === name).length;

/**
 * The id an attack gets for the name written in `lang`, and the edits of the texts. An attack already called that lends its id
 * (a wolf and a rat share their Bite); a name only this attack had is renamed in place, or taken out when it is emptied.
 */
export function nameAttack(data: GameTables, texts: readonly TextRow[], langs: readonly string[], lang: string | null, current: string | undefined, written: string): { name: string | null; edits: Edit[] } {
  const typed = written.trim();
  const ids = attackIds(texts);
  const alone = current !== undefined && ids.includes(current) && usesOf(data, current) <= 1;
  const dropped = alone ? withoutWords(texts, langs, ["content", "attacks", current]) : [];
  if (!typed) return { name: null, edits: dropped };
  const same = ids.find((id) => id !== current && nameIn(texts, lang, "attacks", id).toLowerCase() === typed.toLowerCase());
  if (same !== undefined) return { name: same, edits: dropped };
  if (lang === null) return { name: current ?? null, edits: [] };
  const place = ["content", "attacks"];
  if (alone) {
    // Its name alone, or the `name` beside its battle line.
    const row = nameRowAt(texts, [...place, current]);
    return { name: current, edits: [{ file: textsFile(lang), path: row.path, value: typed, was: row.values[lang] ?? null }] };
  }
  const name = idFrom(typed, ids, "attack");
  return { name, edits: [{ file: textsFile(lang), path: [...place, name], value: typed, was: null }] };
}
