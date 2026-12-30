import {
  diceAverage, entryOf, formatDice, nameOf,
  type Action, type BattlePhase, type Character, type DamagePart, type Dice, type Enemy, type GameState, type Message, type ShopOffer, type Weapon,
} from "@terminal-void/engine";
import { enemyDescription, featureTexts, nameOfText, resolveName, type Locale } from "@/lang";
import { range } from "@/lang/format";
import { armorClass, canUseItem, checkChance, dataOf, featureChecks, featureHere, featureHurtMax, genderOf, isCaster, maxHp, maxMp, raceOf, spellDice } from "@/shared/lib/engine";
import { GAME, LOOK } from "@/shared/lib/game";
import { SCREENS, type Screen } from "@/shared/lib/screens";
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
export const buyAction = ({ item }: ShopOffer): Action => ({ type: "buy", key: item.id });

/** "Back" option, to the game menu unless told otherwise. */
export const backOption = (t: Locale, screen: Screen = SCREENS.menu): Option => ({
  label: t.ui.options.back,
  icon: "back",
  effect: { kind: "go", screen },
});

/** "Potion  (Restores 30 HP.)" — unknown items show their id. */
export function itemLabel(t: Locale, id: string): string {
  const item = entryOf(t.content.items, id);
  return item ? `${item.name}  (${item.description ?? ""})` : id;
}

/** "1d4+1 (2–5)": the dice and the least and most they can give. A flat value stays as it is. */
export const diceWithRange = (d: Dice): string =>
  d.count === 0 ? formatDice(d) : `${formatDice(d)} (${range(d.count + d.bonus, d.count * d.sides + d.bonus)})`;

/** The name of a damage type in the game's texts, in lower case to go after dice ("slashing"); undefined without one. */
export const damageTypeName = (t: Locale, id?: string): string | undefined => (id === undefined ? undefined : nameOfText(entryOf(t.content.damageTypes ?? {}, id))?.toLowerCase());

/** The name of a type of enemy in the game's texts, in lower case to go inside a line. */
const enemyTypeName = (t: Locale, id: string): string => (nameOfText(entryOf(t.content.enemyTypes ?? {}, id)) ?? id).toLowerCase();

/** " + 1d4 nature" for each extra part of a hit, and " + 1d8 radiant against fiend, undead" for one that isn't for every enemy; "" without any. */
export const extraText = (t: Locale, parts: readonly DamagePart[] = []): string =>
  parts.map(({ damage, damageType, against }) => ` + ${formatDice(damage)} ${damageTypeName(t, damageType) ?? damageType}${against ? ` ${t.ui.sheet.against(against.map((type) => enemyTypeName(t, type)).join(", "))}` : ""}`).join("");

/** "1d10 (1–10) slashing + 1d4 nature, +1 magic, crit 18+" — damage dice and its type, its extra damage, plus the weapon's bonuses, if any. */
export const weaponStats = (t: Locale, w: Weapon): string =>
  [[diceWithRange(w.damage), damageTypeName(t, w.damageType)].filter(Boolean).join(" ") + extraText(t, w.extraDamage), w.bonus && t.ui.sheet.magicBonus(w.bonus), w.crit && t.ui.sheet.critFrom(w.crit), w.spellBonus && t.ui.sheet.extraSpell(w.spellBonus)]
    .filter(Boolean)
    .join(", ");

/** The picture of a race or class and a gender (the default one, if it isn't known yet), or the one for all genders. */
export function portraitOf(kind: "races" | "classes", id = "", gender?: string): string | undefined {
  const pictures = LOOK.pictures[kind] ?? {};
  const own = (entryOf(pictures, `${id}_${genderOf(gender)?.id}`) ?? entryOf(pictures, id))?.src;
  // A subrace without one shows its race's.
  const parent = kind === "races" ? GAME.races?.[id]?.of : undefined;
  return own ?? (parent === undefined ? undefined : portraitOf(kind, parent, gender));
}

/** The picture of an item, if it has one. */
export const itemPicture = (id: string): string | undefined => entryOf(LOOK.pictures.items ?? {}, id)?.src;

/** The picture of a skill or a spell, if it has one. */
export const abilityPicture = (kind: "skills" | "spells", id: string): string | undefined => entryOf(LOOK.pictures[kind] ?? {}, id)?.src;

/** The portrait of a hero: of their race or, in games without those, of their class. */
export const heroPortrait = (c: Character | null | undefined): string | undefined => portraitOf("races", raceOf(c?.race)?.id, c?.gender) ?? portraitOf("classes", c?.stats.id, c?.gender);

/** "Elf Mage, level 3 · Null Nave". */
export function heroDetail(t: Locale, { character: c, room }: GameState): string {
  if (!c) return "";
  const race = raceOf(c.race);
  const { gender } = c;
  const about = t.ui.sheet.hero(race && resolveName(t, { ref: "race", id: race.id, gender }), resolveName(t, { ref: "class", id: c.stats.id, gender }), c.level);
  return `${about} · ${resolveName(t, { ref: "room", id: room })}`;
}

/** "+2", "-1". */
export const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));

/** "Axe · 1d10 (1–10)". No brackets around: the dice have their own. */
export const weaponLabel = (t: Locale, w: Weapon): string => `${resolveName(t, { ref: "item", id: w.id })} · ${weaponStats(t, w)}`;

const averageDamage = (w: Weapon): number => diceAverage(w.damage) + (w.bonus ?? 0);

/** Average damage of a weapon next to the equipped one's. */
export const compareWeapon = (t: Locale, c: Character, w: Weapon): string =>
  t.ui.sheet.compareDamage(averageDamage(w), averageDamage(c.weapon));

/** [name, detail] of a shop offer in the given locale. */
export function offerText(t: Locale, { item }: ShopOffer): [string, string] {
  const detail = item.type === "weapon" ? t.ui.sheet.damage(weaponStats(t, item)) : (entryOf(t.content.items, item.id)?.description ?? "");
  return [resolveName(t, { ref: "item", id: item.id }), detail];
}

/** "Goblin  HP 27/27   (marked)" — adds the labels that are on. */
export const tag = (text: string, ...labels: (string | false)[]): string => {
  const on = labels.filter(Boolean).join(", ");
  return on ? `${text}   (${on})` : text;
};

/** "Sito  HP 12/12  Armor 17", and MP for casters. */
export function heroLine(t: Locale, c: Character, armor = armorClass(c)): string {
  const { sheet } = t.ui;
  const line = `${sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level))}   ${sheet.ac(armor)}`;
  // The MP wrap as a whole on narrow phones, not between the name and the number.
  return isCaster(c) ? `${line}   ${sheet.mp(c.mp, maxMp(c.stats, c.level)).replace(" ", "\u00a0")}` : line;
}

/** What players read about a foe: the game's words for an enemy; for a sparring opponent, who it is ("Elf Mage, level 3"). */
function foeDescription(t: Locale, { id, hero }: Enemy): string | undefined {
  if (!hero) return enemyDescription(t, id);
  const { race, gender } = hero;
  return t.ui.sheet.hero(race && resolveName(t, { ref: "race", id: race, gender }), resolveName(t, { ref: "class", id: hero.class, gender }), hero.level);
}

export const toFoe = (t: Locale, enemy: Enemy, ...notes: (string | false)[]): Foe => {
  const description = foeDescription(t, enemy);
  return {
    enemy,
    name: resolveName(t, nameOf(enemy)),
    ...(description !== undefined && { description }),
    hp: t.ui.sheet.foeHp(enemy.hp, enemy.maxHp),
    ac: t.ui.sheet.ac(enemy.ac),
    notes: notes.filter((note) => note !== false),
  };
};

/** "Goblin 2  HP 10/10   Armor 15   (marked)". */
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

/** The kinds of potion the hero can drink now: with something to restore, and with the bonus action left. */
export function potionIds(c: Character, { budget }: BattlePhase): string[] {
  if (!budget.bonus) return [];
  const known = c.inventory.filter((i) => i.type === "potion" && canUseItem(c, i)).map((i) => i.id).filter((id) => entryOf<unknown>(GAME.items, id) !== undefined);
  return [...new Set(known)];
}

/** The kinds of throwable in the bag, once each, if the hero still has an action to throw it. */
export function throwableIds(c: Character, { budget }: BattlePhase): string[] {
  if (budget.actions <= 0) return [];
  return [...new Set(c.inventory.filter((i) => i.type === "throwable").map((i) => i.id))];
}

/** Chance of a skill check, in whole percent: against these enemies if the check is opposed. */
export const checkPercent = (c: Character, key: string, enemies: readonly Enemy[] = []): number => Math.round(checkChance(c, key, enemies) * 100);

/** The short name of the stat a check rolls with, in brackets: " (STR)"; nothing if it has none. */
const statOfCheck = (t: Locale, check: string): string => {
  const { stat } = dataOf("checks", check);
  return GAME.stats && stat !== undefined ? ` (${t.content.stats?.[stat]?.short ?? stat})` : "";
};

/** What there is to try in the room, if it is still there: a line for the description and one option per check that tries it, with its stat. */
export function featureText(t: Locale, game: GameState): { line: string; options: Option[] } | null {
  const c = game.character;
  const key = c && featureHere(game);
  const texts = key ? featureTexts(t.content.features, { ref: "feature", id: key }) : undefined;
  if (!c || !key || !texts) return null;
  const [main] = featureChecks(key);
  const options = featureChecks(key).map(
    (check): Option => ({
      label: `${check === main ? texts.option : (entryOf(texts.options ?? {}, check) ?? texts.option)}${statOfCheck(t, check)}`,
      icon: "search",
      detail: texts.detail({ percent: checkPercent(c, check), hp: featureHurtMax(c, key), mana: isCaster(c) }),
      effect: { kind: "action", action: check === main ? { type: "tryFeature" } : { type: "tryFeature", check } },
    }),
  );
  return { line: texts.here, options };
}

/** A spell's effect in words, with this hero's dice. */
export function spellDetail(t: Locale, c: Character, key: string): string {
  const power = spellDice(c, key);
  const text = entryOf(t.content.spells, key)?.description(power ? formatDice(power) : "") ?? "";
  const damage = dataOf("spells", key).effects.find((effect) => effect.do === "damage");
  const type = power && damage ? [damageTypeName(t, damage.damageType), extraText(t, damage.extraDamage).slice(1)].filter(Boolean).join(" ") : "";
  return type ? `${text} (${type})` : text;
}

/** The options of every key: those of the keys in `first` in that order, then the rest as written. None is lost or doubled. */
export const inOrder = <K extends string>(byKey: Record<K, Option[]>, first: readonly K[] = []): Option[] =>
  [...new Set([...first, ...(Object.keys(byKey) as K[])])].flatMap((key) => byKey[key] ?? []);
