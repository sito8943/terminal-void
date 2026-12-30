// Things of the D&D SRD into a game: what it has, and the edits that add what was picked.
import { ATTRIBUTION, PACK, type Have, type Import, type SrdTable } from "@terminal-void/srd";
import { BUILT_IN_CONDITIONS } from "./conditions";
import { BUILT_IN_WORDS, DEFAULT_KEYS, gameEdit, inGame } from "./things";
import { dataEdit, idsOf, listOf, tableOf, textsOf } from "./data";
import { LOOK_FILE } from "./menus";
import { textsFile } from "./texts";
import type { Edit, Path, Project, TextRow } from "./types";

/** The tables the SRD has things for, in the order the studio shows them. */
export const SRD_TABLES: readonly SrdTable[] = ["stats", "damageTypes", "enemyTypes", "conditions", "items", "enemies", "skills", "spells", "classes", "races"];

/** The SRD has things for it, in this engine's format. */
export const isSrdTable = (table: string): table is SrdTable => (SRD_TABLES as readonly string[]).includes(table) && PACK[table as SrdTable].length > 0;

const isUnder = (path: Path, place: Path) => place.every((key, i) => path[i] === key);

/** What the game has, so an import brings only what it lacks. */
export function haveOf({ editing: { data, texts } }: Project): Have {
  return {
    ids: Object.fromEntries(SRD_TABLES.map((table) => [table, idsOf(data[table])])),
    attacks: [...new Set(texts.filter(({ path }) => isUnder(path, ["content", "attacks"]) && path.length === 3).map(({ path }) => path[2] ?? ""))],
    checks: idsOf(data.checks),
  };
}

/** The SRD's texts are English: in English if the game has it, else in the language players start with. */
export const srdLang = ({ editing: { langs, mainLang } }: Project): string | undefined => (langs.includes("en") ? "en" : (mainLang ?? langs[0]));

/** What a language has at a place now, as one value: a text, or a table of the texts under it. `null`: nothing. */
function nowAt(texts: readonly TextRow[], lang: string, place: Path): unknown {
  const under = texts.filter(({ path, values }) => isUnder(path, place) && values[lang] != null);
  if (under.length === 0) return null;
  const own = under.find(({ path }) => path.length === place.length);
  if (own) return own.values[lang];
  return Object.fromEntries(under.map(({ path, values }) => [path.slice(place.length).join("."), values[lang]]));
}

/** The edits that add an import: rows, their texts, the attack names, and the SRD's credit once. */
export function importEdits(project: Project, { entries, attacks }: Import): Edit[] {
  const { data, texts, credits } = project.editing;
  const lang = srdLang(project);
  const text = (place: Path, value: unknown): Edit[] => (lang === undefined ? [] : [{ file: textsFile(lang), path: place, value, was: nowAt(texts, lang, place) }]);
  const credit: Edit[] = credits?.includes(ATTRIBUTION) ? [] : [{ file: LOOK_FILE, path: ["credits"], value: [...(credits ?? []), ATTRIBUTION], was: credits }];
  // A game's first conditions table: the built-in ones come too (the SRD's), so what used them keeps working.
  const firstConditions = data.conditions === undefined && entries.some(({ table }) => table === "conditions");
  // A game with a conditions table, even an empty one, needs in it the ones its new spells leave (Sleep: asleep) and its new races never get (Elf: asleep).
  const hasTable = data.conditions !== undefined || firstConditions;
  const left = new Set(
    entries.flatMap(({ table, entry }) => [
      ...(table === "spells" ? listOf(entry.row.effects).flatMap((effect) => textsOf([tableOf(effect).condition, tableOf(effect).becomes])) : []),
      ...(table === "races" && Array.isArray(entry.row.conditionImmunities) ? entry.row.conditionImmunities.map(String) : []),
    ]),
  );
  const wanted = (id: string) => firstConditions || (hasTable && left.has(id) && !idsOf(data.conditions).includes(id));
  // The SRD's own when it has one (Prone, Paralyzed); Asleep is this engine's.
  const builtIns = hasTable
    ? Object.entries(BUILT_IN_CONDITIONS)
        .filter(([id]) => wanted(id) && !entries.some(({ table, entry }) => table === "conditions" && entry.id === id))
        .map(([id, row]) => ({ table: "conditions" as const, entry: PACK.conditions.find((one) => one.id === id) ?? { id, row, text: BUILT_IN_WORDS[id] ?? { name: id }, brief: "", needs: [], cut: [], tags: {} } }))
    : [];
  // What they set in game.json where it says nothing yet (a class's starter weapon), and the first race as the one heroes have.
  const settings = entries.flatMap(({ entry }) => (entry.game ?? []).filter(({ path }) => inGame(data, ...path) === undefined).map(({ path, value }) => gameEdit(data, path, value)));
  const firstRace = entries.find(({ table }) => table === "races");
  const defaultKey = DEFAULT_KEYS.races;
  const byDefault = firstRace && defaultKey && inGame(data, defaultKey) === undefined ? [gameEdit(data, [defaultKey], firstRace.entry.id)] : [];
  return [
    ...[...builtIns, ...entries].flatMap(({ table, entry }) => [dataEdit(data, table, [entry.id], entry.row), ...text(["content", table, entry.id], entry.text)]),
    ...settings,
    ...byDefault,
    ...Object.entries(attacks).flatMap(([name, label]) => text(["content", "attacks", name], label)),
    ...credit,
  ];
}
