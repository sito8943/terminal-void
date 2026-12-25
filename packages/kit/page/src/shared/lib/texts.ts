import { placeOf } from "@/lang/labels";
import type { Edit, Path, Problem, Project, TextRow, TextValue } from "./types";

export const textsFile = (lang: string): string => `texts/${lang}.json`;
export const keyOf = (lang: string, path: Path): string => JSON.stringify([lang, ...path]);

/** A list of lines is written one per line; empty ones are left out. */
export const toField = (value: TextValue | null | undefined): string => (Array.isArray(value) ? value.join("\n") : (value ?? ""));
export const fromField = (text: string, isList: boolean): TextValue =>
  isList ? text.split("\n").filter((line) => line.trim() !== "") : text.replace(/\s*\n\s*/g, " ");

export const isSame = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Those of a place and of what is inside it. */
export const problemsAt = (problems: readonly Problem[], where: string): Problem[] =>
  problems.filter((problem) => problem.where === where || problem.where.startsWith(`${where}.`) || problem.where.startsWith(`${where}[`));

/** Those of a text. When nothing of its thing is written, the checker says it once, for all of them: each empty one is told. */
export function problemsOfText(problems: readonly Problem[], lang: string, { path, values }: TextRow, missing: string): Problem[] {
  const own = problemsAt(problems, `texts.${lang}.${path.join(".")}`);
  const parent = problems.find(({ where }) => path[0] === "content" && where === `texts.${lang}.${path.slice(0, -1).join(".")}`);
  return parent && own.length === 0 && values[lang] == null ? [{ ...parent, message: missing }] : own;
}

export const isInside = (path: Path, place: Path): boolean => place.every((key, i) => path[i] === key);

/** The row of a place, also when nothing is written there in any language. */
export const rowAt = (rows: readonly TextRow[], path: Path): TextRow => rows.find((row) => isSame(row.path, path)) ?? { path, blanks: [], values: {} };

/** What a language says right after a place, in the same list. */
function nextOf(rows: readonly TextRow[], lang: string, place: Path): string | undefined {
  const parent = place.slice(0, -1);
  const keys = [...new Set(rows.filter(({ path, values }) => values[lang] != null && path.length >= place.length && isInside(path, parent)).map(({ path }) => path[parent.length]))];
  return keys[keys.indexOf(place.at(-1)) + 1];
}

/** Everything written under a place, taken out of every language. */
export function withoutWords(rows: readonly TextRow[], langs: readonly string[], place: Path): Edit[] {
  const own = rows.filter(({ path }) => isInside(path, place));
  return langs.flatMap((lang): Edit[] => {
    const said = own.filter(({ values }) => values[lang] != null);
    if (said.length === 0) return [];
    const whole = said.find(({ path }) => path.length === place.length);
    const was = whole ? whole.values[lang] : Object.fromEntries(said.map(({ path, values }) => [path[place.length] ?? "", values[lang]]));
    const next = nextOf(rows, lang, place);
    return [{ file: textsFile(lang), path: place, value: null, was, ...(next !== undefined && { next }) }];
  });
}

/** What a thing of the game is called in this language, or in the first one that says it; its id if none does. */
export function nameIn(rows: readonly TextRow[], lang: string | null, table: string, id: string): string {
  const row = rows.find(({ path }) => path[0] === "content" && path[1] === table && path[2] === id && (path.length === 3 || (path.length === 4 && path[3] === "name")));
  const names = [lang === null ? null : row?.values[lang], ...Object.values(row?.values ?? {})];
  return names.find((name): name is string => typeof name === "string" && name !== "") ?? id;
}

/** The short name of an ability ("STR"); its id in capitals if it has none. */
export function shortIn(rows: readonly TextRow[], lang: string | null, id: string): string {
  const row = rows.find(({ path }) => path.join("\n") === ["content", "abilities", id, "short"].join("\n"));
  const names = [lang === null ? null : row?.values[lang], ...Object.values(row?.values ?? {})];
  return names.find((name): name is string => typeof name === "string" && name !== "") ?? id.toUpperCase();
}

/** Whether a row has the words the maker looks for: in its texts, its place or its label. */
export function matches({ path, values }: TextRow, search: string): boolean {
  const wanted = search.trim().toLowerCase();
  return [path.join("."), placeOf(path).label, ...Object.values(values).map(toField)].some((text) => text.toLowerCase().includes(wanted));
}

/** How many texts nobody wrote yet in a language, of the ones the checker asks for. */
export const missingIn = ({ problems, editing: { texts } }: Project, lang: string): number =>
  texts.filter((row) => toField(row.values[lang]).trim() === "" && problemsOfText(problems, lang, row, "").length > 0).length;
