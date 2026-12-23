import { placeOf } from "../lang/labels";
import type { Path, Problem, TextRow, TextValue } from "./types";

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

export const problemsOfText = (problems: readonly Problem[], lang: string, path: Path): Problem[] => problemsAt(problems, `texts.${lang}.${path.join(".")}`);

/** Whether a row has the words the maker looks for: in its texts, its place or its label. */
export function matches({ path, values }: TextRow, search: string): boolean {
  const wanted = search.trim().toLowerCase();
  return [path.join("."), placeOf(path).label, ...Object.values(values).map(toField)].some((text) => text.toLowerCase().includes(wanted));
}
