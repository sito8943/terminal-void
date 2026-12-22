import {
  checkChance, chestHurtMax, diceAverage, featureHere, formatDice, isCaster, spellDice,
  type Action, type Character, type CheckKey, type GameState, type ShopOffer, type SpellKey, type Weapon,
} from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { SCREENS, type Screen } from "../lib/screens";
import type { Option, ScreenView } from "./types";

/** Typed command → option: a number ("1") or the start of a label ("att" → Attack). */
export function matchOption(options: Option[], input: string): Option | undefined {
  const text = input.trim().toLowerCase();
  if (!text) return undefined;
  const n = Number(text);
  if (Number.isInteger(n)) return options[n - 1];
  return options.find((o) => o.label.toLowerCase().startsWith(text));
}

/** Typed text → listed option, or a shortcut by its label (numbers only pick listed options). */
export function matchCommand(view: Pick<ScreenView, "options" | "shortcuts">, input: string): Option | undefined {
  const listed = matchOption(view.options, input);
  if (listed || !Number.isNaN(Number(input))) return listed;
  return matchOption(view.shortcuts ?? [], input);
}

/** Shop offer → buy action (keeps the item/weapon key types narrow). */
export const buyAction = (o: ShopOffer): Action =>
  o.kind === "item" ? { type: "buy", kind: "item", key: o.key } : { type: "buy", kind: "weapon", key: o.key };

/** "Back" option, to the game menu unless told otherwise. */
export const backOption = (t: Locale, screen: Screen = SCREENS.menu): Option => ({
  label: t.ui.options.back,
  effect: { kind: "go", screen },
});

/** "Potion  (Restores 30 HP.)" — unknown items show their id. */
export function itemLabel(t: Locale, id: string): string {
  const item = (t.content.items as Record<string, { name: string; description: string }>)[id];
  return item ? `${item.name}  (${item.description})` : id;
}

/** "1d8+2, crit 17+" — damage dice plus the weapon's bonuses, if any. */
export const weaponStats = (t: Locale, w: Weapon): string =>
  [formatDice(w.damage), w.crit && t.ui.sheet.critFrom(w.crit), w.defense && t.ui.sheet.extraDef(w.defense), w.spellPower && t.ui.sheet.extraSpell(w.spellPower)]
    .filter(Boolean)
    .join(", ");

/** "Axe (1d10+2)". */
export const weaponLabel = (t: Locale, w: Weapon): string => `${resolveName(t, { ref: "weapon", id: w.id })} (${weaponStats(t, w)})`;

/** Average damage of a weapon next to the equipped one's. */
export const compareWeapon = (t: Locale, c: Character, w: Weapon): string =>
  t.ui.sheet.compareDamage(diceAverage(w.damage), diceAverage(c.weapon.damage));

/** [name, detail] of a shop offer in the given locale. */
export function offerText(t: Locale, o: ShopOffer): [string, string] {
  return o.kind === "item"
    ? [t.content.items[o.key].name, t.content.items[o.key].description]
    : [t.content.weapons[o.key], t.ui.sheet.damage(weaponStats(t, o.weapon))];
}

/** "Goblin  HP 27/27   (marked)" — adds the labels that are on. */
export const tag = (text: string, ...labels: (string | false)[]): string => {
  const on = labels.filter(Boolean).join(", ");
  return on ? `${text}   (${on})` : text;
};

/** Chance of a skill check, in whole percent. */
export const checkPercent = (c: Character, key: CheckKey): number => Math.round(checkChance(c, key) * 100);

/** The room's chest or inscription, if it is still there: a line for the description and its option. */
export function featureText(t: Locale, game: GameState): { line: string; option: Option } | null {
  const c = game.character;
  const { lines, options } = t.ui;
  switch (c && featureHere(game)) {
    case "chest":
      return c && {
        line: lines.chestHere,
        option: { label: options.force, detail: lines.forceDetail(checkPercent(c, "force"), chestHurtMax(c)), effect: { kind: "action", action: { type: "force" } } },
      };
    case "inscription":
      return c && {
        line: lines.inscriptionHere,
        option: { label: options.decipher, detail: lines.decipherDetail(checkPercent(c, "decipher"), isCaster(c)), effect: { kind: "action", action: { type: "decipher" } } },
      };
    default:
      return null;
  }
}

/** A spell's effect in words, with this hero's dice. */
export function spellDetail(t: Locale, c: Character, key: SpellKey): string {
  const power = spellDice(c, key);
  return t.content.spells[key].description(power ? formatDice(power) : "");
}
