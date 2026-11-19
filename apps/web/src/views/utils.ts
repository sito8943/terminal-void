import { formatDice, type Action, type ShopOffer } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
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

/** "Back to the game menu" option. */
export const backOption = (t: Locale): Option => ({
  label: t.ui.options.back,
  effect: { kind: "go", screen: SCREENS.menu },
});

/** "Potion  (Restores 30 HP.)" — unknown items show their id. */
export function itemLabel(t: Locale, id: string): string {
  const item = (t.content.items as Record<string, { name: string; description: string }>)[id];
  return item ? `${item.name}  (${item.description})` : id;
}

/** [name, detail] of a shop offer in the given locale. */
export function offerText(t: Locale, o: ShopOffer): [string, string] {
  return o.kind === "item"
    ? [t.content.items[o.key].name, t.content.items[o.key].description]
    : [t.content.weapons[o.key], t.ui.sheet.damage(formatDice(o.damage))];
}
