import { isTable, LOOK_FILE } from "./menus";
import { isSame, textsFile } from "./texts";
import type { Change, Menus, Project, TextValue } from "./types";

function changedMenus(menus: Menus, [part, id]: readonly string[], value: unknown): Menus {
  if (part === "campOnly") return { ...menus, campOnly: value as string[] | null };
  if (part === "autoSave") return { ...menus, autoSave: value as boolean | null };
  if (part !== "options" || id === undefined) return menus;
  const { [id]: _, ...others } = isTable(menus.options) ? menus.options : {};
  return { ...menus, options: value === null ? others : { ...others, [id]: value } };
}

/** The project with a saved change in it, so the page doesn't wait until the files are read again. */
export function withChange(project: Project, { file, path, value }: Pick<Change, "file" | "path" | "value">): Project {
  const { editing } = project;
  if (file === LOOK_FILE) return editing.menus ? { ...project, editing: { ...editing, menus: changedMenus(editing.menus, path, value) } } : project;
  const lang = editing.langs.find((name) => textsFile(name) === file);
  if (lang === undefined) return project;
  const texts = editing.texts.map((row) => (isSame(row.path, path) ? { ...row, values: { ...row.values, [lang]: value as TextValue | null } } : row));
  return { ...project, editing: { ...editing, texts } };
}
