import type { ReadProject } from "./types";
import { changedData } from "./data";
import { STUDIO_FILE } from "./map";
import { isTable, LOOK_FILE } from "./menus";
import { isInside, isSame, textsFile } from "./texts";
import type { Edit, Menus, Path, Places, TextRow, TextValue } from "./types";

function changedMenus(menus: Menus, [part, id]: readonly string[], value: unknown): Menus {
  if (part === "campOnly") return { ...menus, campOnly: value as string[] | null };
  if (part === "hiddenOptions") return { ...menus, hiddenOptions: value as string[] | null };
  if (part === "layout") {
    if (id === undefined) return { ...menus, layout: value as Record<string, unknown> | null };
    const { [id]: _, ...others } = menus.layout ?? {};
    return { ...menus, layout: value === null ? others : { ...others, [id]: value } };
  }
  if (part === "blackScreens") return { ...menus, blackScreens: value as string[] | null };
  if (part === "shadeMenuOnly") return { ...menus, shadeMenuOnly: value as string[] | null };
  if (part === "songs") return { ...menus, songs: value as Record<string, string> | null };
  if (part === "autoSave") return { ...menus, autoSave: value as boolean | null };
  if (part !== "options" || id === undefined) return menus;
  const { [id]: _, ...others } = isTable(menus.options) ? menus.options : {};
  return { ...menus, options: value === null ? others : { ...others, [id]: value } };
}

/** The texts in a value, with their places. */
const leavesOf = (path: Path, value: unknown): (readonly [Path, unknown])[] =>
  isTable(value) ? Object.entries(value).flatMap(([key, inner]) => leavesOf([...path, key], inner)) : [[path, value]];

/** A text, or everything written under a place (a room that is added or taken out). A place nobody wrote in yet gets its row. */
function changedTexts(rows: TextRow[], langs: readonly string[], lang: string, path: Path, value: unknown): TextRow[] {
  const leaves = leavesOf(path, value).filter(([, text]) => text !== null);
  const textAt = (place: Path) => (leaves.find(([leaf]) => isSame(leaf, place))?.[1] ?? null) as TextValue | null;
  // A name alone that becomes { name, description } is its parts now: the whole one goes, unless another language still says it so.
  const isGone = (row: TextRow) => isTable(value) && isSame(row.path, path) && Object.values(row.values).every((one) => one === null);
  const changed = rows.map((row) => (isInside(row.path, path) ? { ...row, values: { ...row.values, [lang]: textAt(row.path) } } : row)).filter((row) => !isGone(row));
  const added = leaves.filter(([leaf]) => !rows.some((row) => isSame(row.path, leaf)));
  const nobody = Object.fromEntries(langs.map((name) => [name, null]));
  return [...changed, ...added.map(([leaf]) => ({ path: leaf, blanks: [], values: { ...nobody, [lang]: textAt(leaf) } }))];
}

/** The project with a saved edit in it, so the page doesn't wait until the files are read again. */
export function withEdit<T extends ReadProject>(project: T, edit: Pick<Edit, "file" | "path" | "value" | "next">): T {
  const { editing } = project;
  const { file, path, value } = edit;
  if (file === LOOK_FILE && path[0] === "credits") return { ...project, editing: { ...editing, credits: value as string[] | null } };
  if (file === LOOK_FILE) return editing.menus ? { ...project, editing: { ...editing, menus: changedMenus(editing.menus, path, value) } } : project;
  const lang = editing.langs.find((name) => textsFile(name) === file);
  if (lang !== undefined) return { ...project, editing: { ...editing, texts: changedTexts(editing.texts, editing.langs, lang, path, value) } };
  if (file === STUDIO_FILE) return { ...project, editing: { ...editing, [path[0] === "screens" ? "screenPlaces" : "places"]: value as Places | null } };
  return { ...project, editing: { ...editing, data: changedData(editing.data, edit) } };
}
