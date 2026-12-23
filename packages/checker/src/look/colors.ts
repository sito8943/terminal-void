import { obj, str } from "../data";
import { error, warning } from "../report";
import type { Problem } from "../types";
import { COLOR_TOKENS, HEX_COLOR, LOOK_ID, MIN_CONTRAST } from "./constants";
import type { Subject } from "./types";
import { contrast } from "./utils";

/** The look's id and its colors. */
export function colors({ look }: Subject): Problem[] {
  const out: Problem[] = [];
  if (!LOOK_ID.test(str(look.id) ?? "")) {
    out.push(error("look.id", `"${String(look.id)}" can't name saves and caches. Use lowercase letters, numbers and hyphens.`));
  }
  const tokens = obj(look.colors);
  const hex = (name: string): string | undefined => (HEX_COLOR.test(str(tokens[name]) ?? "") ? str(tokens[name]) : undefined);
  const bg = hex("bg");
  for (const name of COLOR_TOKENS) {
    const color = hex(name);
    if (color === undefined) {
      out.push(error(`look.colors.${name}`, `"${String(tokens[name])}" is not a color. Write it like "#0b0f0c".`));
    } else if (bg !== undefined && name !== "bg" && contrast(color, bg) < MIN_CONTRAST) {
      const ratio = contrast(color, bg).toFixed(1);
      out.push(warning(`look.colors.${name}`, `Hard to read on bg: contrast ${ratio}:1, and text needs ${MIN_CONTRAST}:1. Use a lighter color (or a darker bg).`));
    }
  }
  return out;
}
