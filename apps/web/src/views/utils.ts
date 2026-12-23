import {
  armorClass, diceAverage, entryOf, formatDice, nameOf,
  type Action, type BattlePhase, type Character, type CheckKey, type Enemy, type GameState, type Message, type ShopOffer, type Weapon,
} from "@terminal-void/engine";
import { ITEMS } from "@terminal-void/game";
import { resolveName, type Locale } from "../lang";
import { checkChance, chestHurtMax, dataOf, featureHere, isCaster, maxHp, maxMp, spellDice } from "../lib/engine";
import { SCREENS, type Screen } from "../lib/screens";
import type { Foe, Option, ScreenView } from "./types";

/** How typed text and labels are compared: no capitals, no accents, and "atacar goblin" is as good as "atacar a goblin". */
const plain = (text: string): string =>
  text.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ a (?=\S)/g, " ");

/** Typed command → option: a number ("1") or the start of a label ("att" → Attack). */
export function matchOption(options: Option[], input: string): Option | undefined {
  const text = plain(input);
  if (!text) return undefined;
  const n = Number(text);
  if (Number.isInteger(n)) return options[n - 1];
  return options.find((o) => plain(o.label).startsWith(text));
}

/** Typed text → listed option, or a shortcut by its label (numbers only pick listed options). */
export function matchCommand(view: Pick<ScreenView, "options" | "shortcuts">, input: string): Option | undefined {
  const listed = matchOption(view.options, input);
  if (listed || !Number.isNaN(Number(input))) return listed;
  return matchOption(view.shortcuts ?? [], input);
}

/** Shop offer → buy action. */
export const buyAction = (o: ShopOffer): Action =>
  o.kind === "item" ? { type: "buy", kind: "item", key: o.key } : { type: "buy", kind: "weapon", key: o.key };

/** "Back" option, to the game menu unless told otherwise. */
export const backOption = (t: Locale, screen: Screen = SCREENS.menu): Option => ({
  label: t.ui.options.back,
  effect: { kind: "go", screen },
});

/** "Potion  (Restores 30 HP.)" — unknown items show their id. */
export function itemLabel(t: Locale, id: string): string {
  const item = entryOf(t.content.items, id);
  return item ? `${item.name}  (${item.description})` : id;
}

/** "1d10, +1 magic, crit 18+" — damage dice plus the weapon's bonuses, if any. */
export const weaponStats = (t: Locale, w: Weapon): string =>
  [formatDice(w.damage), w.bonus && t.ui.sheet.magicBonus(w.bonus), w.crit && t.ui.sheet.critFrom(w.crit), w.spellBonus && t.ui.sheet.extraSpell(w.spellBonus)]
    .filter(Boolean)
    .join(", ");

/** "Axe (1d10)". */
export const weaponLabel = (t: Locale, w: Weapon): string => `${resolveName(t, { ref: "weapon", id: w.id })} (${weaponStats(t, w)})`;

const averageDamage = (w: Weapon): number => diceAverage(w.damage) + (w.bonus ?? 0);

/** Average damage of a weapon next to the equipped one's. */
export const compareWeapon = (t: Locale, c: Character, w: Weapon): string =>
  t.ui.sheet.compareDamage(averageDamage(w), averageDamage(c.weapon));

/** [name, detail] of a shop offer in the given locale. */
export function offerText(t: Locale, o: ShopOffer): [string, string] {
  return o.kind === "item"
    ? [resolveName(t, { ref: "item", id: o.key }), entryOf(t.content.items, o.key)?.description ?? ""]
    : [resolveName(t, { ref: "weapon", id: o.key }), t.ui.sheet.damage(weaponStats(t, o.weapon))];
}

/** "Goblin  HP 27/27   (marked)" — adds the labels that are on. */
export const tag = (text: string, ...labels: (string | false)[]): string => {
  const on = labels.filter(Boolean).join(", ");
  return on ? `${text}   (${on})` : text;
};

/** "Sito  HP 12/12  AC 17", and MP for casters. */
export function heroLine(t: Locale, c: Character): string {
  const { sheet } = t.ui;
  const line = `${sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level))}   ${sheet.ac(armorClass(c))}`;
  return isCaster(c) ? `${line}   ${sheet.mp(c.mp, maxMp(c.stats, c.level))}` : line;
}

export const toFoe = (t: Locale, enemy: Enemy, ...notes: (string | false)[]): Foe => ({
  enemy,
  name: resolveName(t, nameOf(enemy)),
  hp: t.ui.sheet.foeHp(enemy.hp, enemy.maxHp),
  ac: t.ui.sheet.ac(enemy.ac),
  notes: notes.filter((note) => note !== false),
});

/** "Goblin 2  HP 10/10   AC: 15   (marked)". */
export const foeLine = ({ name, hp, ac, notes }: Foe): string => tag(`${name}  ${hp}   ${ac}`, ...notes);

/** "Goblin 1 ×2, Goblin 2" */
export const countNames = (names: string[]): string =>
  [...new Set(names)]
    .map((name) => ({ name, times: names.filter((n) => n === name).length }))
    .map(({ name, times }) => (times > 1 ? `${name} ×${times}` : name))
    .join(", ");

/** The log from the start of the last fight on (all of it if the start is no longer kept). */
export const lastFight = (log: readonly Message[]): readonly Message[] =>
  log.slice(Math.max(log.map((m) => m.key).lastIndexOf("log.started"), 0));

/** The kinds of potion the hero can drink now: hurt, and with the bonus action left. */
export function potionIds(c: Character, { budget }: BattlePhase): string[] {
  if (!budget.bonus || c.hp >= maxHp(c.stats, c.level)) return [];
  const known = c.inventory.map((i) => i.id).filter((id) => entryOf<unknown>(ITEMS, id) !== undefined);
  return [...new Set(known)];
}

/** Times a skill can be used per battle; null if there is no limit. */
export const usesOf = (key: string): number | null => dataOf("skills", key).uses ?? null;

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
export function spellDetail(t: Locale, c: Character, key: string): string {
  const power = spellDice(c, key);
  return entryOf(t.content.spells, key)?.description(power ? formatDice(power) : "") ?? "";
}
