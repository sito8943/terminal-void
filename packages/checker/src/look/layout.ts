import { isObj, obj } from "../data";
import { suggestion, warning } from "../report";
import type { Problem } from "../types";
import { BOX_COLOR, RADIUS_PIXELS } from "./constants";
import type { Subject } from "./types";

const BOXES = ["corner", "button"];
const BOX_KEYS = ["background", "radius"];

/** The boxes of the buttons in the corners of the screen: parts that don't exist, and colors and corners that can't be drawn. */
export function layout({ look }: Subject): Problem[] {
  if (look.layout === undefined) return [];
  if (!isObj(look.layout)) return [warning("layout", 'It is not a table, so it is not used. Write { "button": { "background": "#3a2a10", "radius": 6 } }.')];
  return Object.entries(obj(look.layout)).flatMap(([key, value]) => {
    const where = `layout.${key}`;
    return BOXES.includes(key) ? wrongBox(where, value) : [warning(where, `The layout has no "${key}", so it is never used. ${suggestion(key, BOXES)}`)];
  });
}

function wrongBox(where: string, box: unknown): Problem[] {
  if (!isObj(box)) return [warning(where, 'It has to be a table, like { "background": "#1a1208cc", "radius": 8 }.')];
  const { min, max } = RADIUS_PIXELS;
  return Object.entries(obj(box)).flatMap(([key, value]) => {
    const at = `${where}.${key}`;
    if (!BOX_KEYS.includes(key)) return [warning(at, `A box has no "${key}", so it is never used. ${suggestion(key, BOX_KEYS)}`)];
    if (key === "background") return typeof value === "string" && BOX_COLOR.test(value) ? [] : [warning(at, "A color is #rrggbb, or #rrggbbaa with its opacity.")];
    return typeof value === "number" && value >= min && value <= max ? [] : [warning(at, `A radius is a number of pixels from ${min} to ${max}.`)];
  });
}
