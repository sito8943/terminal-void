import type { AppLook } from "@terminal-void/look";
import { list, obj, str } from "../data";
import { error } from "../report";
import type { Problem } from "../types";

/** The files the page names are in the game's `public/`. `has` says whether one is. */
export function checkFiles(look: AppLook, has: (file: string) => boolean): Problem[] {
  const app = obj(look);
  const icons = obj(app.icons);
  const named = [
    ...(app.font === undefined ? [] : [{ where: "look.font.file", file: obj(app.font).file }]),
    { where: "look.icons.page.src", file: obj(icons.page).src },
    ...list(icons.app).map((icon, i) => ({ where: `look.icons.app[${i}].src`, file: obj(icon).src })),
  ];
  return named.flatMap(({ where, file }) => {
    const name = str(file);
    if (name !== undefined && has(name)) return [];
    return [error(where, `The file "${String(file)}" is not in public/. Put it there, or fix the name.`)];
  });
}
