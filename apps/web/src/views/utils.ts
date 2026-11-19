import type { Action, ShopOffer } from "@terminal-void/engine";
import type { Option } from "./types";

/** Typed command → option: a number ("1") or the start of a label ("att" → Attack). */
export function matchOption(options: Option[], input: string): Option | undefined {
  const text = input.trim().toLowerCase();
  if (!text) return undefined;
  const n = Number(text);
  if (Number.isInteger(n)) return options[n - 1];
  return options.find((o) => o.label.toLowerCase().startsWith(text));
}

/** Shop offer → buy action (keeps the item/weapon key types narrow). */
export const buyAction = (o: ShopOffer): Action =>
  o.kind === "item" ? { type: "buy", kind: "item", key: o.key } : { type: "buy", kind: "weapon", key: o.key };
