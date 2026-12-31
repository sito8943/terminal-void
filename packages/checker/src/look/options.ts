import { isObj, obj } from "../data";
import { suggestion, warning } from "../report";
import type { Problem } from "../types";
import { ICON_PIXELS, ICON_ROW, ICON_SIZE, OPTION_ICONS, OPTION_SHOWS } from "./constants";
import type { Subject } from "./types";

/** How the options are shown: options and ways that don't exist, icons that can't be told apart alone, and broken drawings. */
export function options({ look }: Subject): Problem[] {
  if (look.options === undefined) return [];
  if (!isObj(look.options)) return [warning("options", `It is not a table, so it is not used. Write { default: "both", save: "icon" }.`)];
  const ids = Object.keys(OPTION_ICONS);
  return Object.entries(obj(look.options)).flatMap(([id, value]) => {
    const where = `options.${id}`;
    if (id === "size") return wrongSize(where, value);
    const show = isObj(value) ? obj(value).show : value;
    const ways = show === undefined && isObj(value) ? [] : wrongShow(where, id, show);
    if (id === "default") return ways;
    if (!ids.includes(id)) return [warning(where, `No option is called "${id}", so it is never used. ${suggestion(id, ids)}`)];
    const wide = isObj(value) && !["undefined", "boolean"].includes(typeof obj(value).wide) ? [warning(`${where}.wide`, "It has to be true or false.")] : [];
    const size = isObj(value) && obj(value).size !== undefined ? wrongSize(`${where}.size`, obj(value).size) : [];
    return [...ways, ...wide, ...size, ...(isObj(value) && obj(value).icon !== undefined ? wrongDrawing(`${where}.icon`, obj(value).icon) : [])];
  });
}

function wrongSize(where: string, size: unknown): Problem[] {
  const { min, max } = ICON_PIXELS;
  return typeof size === "number" && size >= min && size <= max ? [] : [warning(where, `An icon's size is a number of pixels from ${min} to ${max}. Without it, 20.`)];
}

function wrongShow(where: string, id: string, show: unknown): Problem[] {
  if (typeof show !== "string" || !OPTION_SHOWS.includes(show)) return [warning(where, `It has to be one of ${OPTION_SHOWS.map((s) => `"${s}"`).join(", ")}.`)];
  if (show !== "icon") return [];
  if (id === "default") return [warning(where, `Every option would lose its text. Use "both", and "icon" only for the ones everybody knows, like save.`)];
  const changes = Object.hasOwn(OPTION_ICONS, id) && OPTION_ICONS[id];
  return changes ? [warning(where, `The text of this option changes (where to, which one, how many), and players need to read it. Use "both".`)] : [];
}

function wrongDrawing(where: string, drawing: unknown): Problem[] {
  const ok = Array.isArray(drawing) && drawing.length === ICON_SIZE && drawing.every((row: unknown) => typeof row === "string" && ICON_ROW.test(row));
  return ok ? [] : [warning(where, `An icon is a list of ${ICON_SIZE} texts of ${ICON_SIZE} characters each: "#" is painted, "." is not.`)];
}
