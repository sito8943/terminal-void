// Character and enemy helpers. All functions return new objects.

import { entryOf, lookup, type GameData } from "../game-data";
import { line, msg } from "../messages/utils";
import { withRace } from "./utils";
import { NAME_MIN_LENGTH, NAME_PATTERN } from "./constants";
import { rollDice } from "../dice";
import { mergedAmounts } from "../damage/amounts";
import type { Rng } from "../rng";
import { maxHp, maxMp, xpToNextLevel } from "../stats";
import type { Character, Enemy, GenderData, Item, Message, Potion, RaceStats, StartingItems, Weapon } from "../types";

/** Returns the first validation error for a character name, or null when valid. */
export function validateName(name: string): Message | null {
  if (!name) return line("error.nameEmpty", "error");
  if (name.length < NAME_MIN_LENGTH) return msg("error.nameShort", { min: NAME_MIN_LENGTH }, "error");
  if (!NAME_PATTERN.test(name)) return line("error.nameLetters", "error");
  return null;
}

export function createItem(game: GameData, key: string): Item {
  const item = lookup(game, "items", key);
  if (item.type === "weapon" || item.type === "throwable") return { ...item, damage: { ...item.damage } };
  const { hp, mp } = item.effect;
  return { ...item, effect: { ...(hp && { hp: { ...hp } }), ...(mp && { mp: { ...mp } }) } };
}

/** `createItem`, where only one type will do. */
function createTyped<T extends Item["type"]>(game: GameData, key: string, type: T): Extract<Item, { type: T }> {
  const item = createItem(game, key);
  if (item.type !== type) throw new Error(`The item "${key}" is not a ${type}`);
  return item as Extract<Item, { type: T }>;
}

export const createWeapon = (game: GameData, key: string): Weapon => createTyped(game, key, "weapon");
export const createPotion = (game: GameData, key: string): Potion => createTyped(game, key, "potion");

/** What a subrace adds to its race's lists: both count. */
const RACE_LISTS = ["immune", "absorbs", "conditionImmunities"] as const;

/** A subrace on top of its race: its numbers replace the race's, its stats go by stat, its lists add to the race's. */
function withParent(game: GameData, races: Readonly<Record<string, RaceStats>>, race: RaceStats): RaceStats {
  const parent = race.of === undefined ? undefined : entryOf(races, race.of);
  if (!parent) return race;
  const lists = Object.fromEntries(
    RACE_LISTS.flatMap((key) => {
      const both = [...new Set([...(parent[key] ?? []), ...(race[key] ?? [])])];
      return both.length > 0 ? [[key, both]] : [];
    }),
  );
  // How much: the subrace's percent of a type over its race's.
  const amounts = Object.fromEntries(
    (["weak", "resists"] as const).flatMap((list) => {
      const both = mergedAmounts(game, list, parent[list], race[list]);
      return both === undefined ? [] : [[list, both]];
    }),
  );
  const items = parent.startingItems || race.startingItems ? { startingItems: { ...parent.startingItems, ...race.startingItems } } : {};
  const checks = parent.checks || race.checks ? { checks: { ...parent.checks, ...race.checks } } : {};
  return { ...parent, ...race, ...(parent.stats || race.stats ? { stats: { ...parent.stats, ...race.stats } } : {}), ...items, ...checks, ...amounts, ...lists, magicResistance: parent.magicResistance === true || race.magicResistance === true, playable: race.playable };
}

/** The races whose heroes are of another one: those that have subraces. */
export const subracesOf = ({ races = {} }: GameData, id: string): string[] => Object.keys(races).filter((key) => races[key]?.of === id);

/** Heroes can be of this race: its own row says, a subrace doesn't take it from its race (missing: yes). */
export const isPlayable = ({ races = {} }: GameData, id: string): boolean => {
  const race = entryOf(races, id);
  return race !== undefined && race.playable !== false;
};

/** The subraces a new hero can pick. While a race has some, heroes are of one of them, not of the race. */
export const playableSubracesOf = (game: GameData, id: string): string[] => subracesOf(game, id).filter((key) => isPlayable(game, key));

/** The races on the race screen: those without a race above them that are playable or have playable subraces. */
export const heroRacesOf = (game: GameData): string[] =>
  Object.keys(game.races ?? {}).filter((key) => game.races?.[key]?.of === undefined && (isPlayable(game, key) || playableSubracesOf(game, key).length > 0));

/** What the race screen offers: each hero race, or its playable subraces in its place (a race with some is never picked as it is). */
export const raceChoicesOf = (game: GameData): string[] =>
  heroRacesOf(game).flatMap((key) => {
    const subraces = playableSubracesOf(game, key);
    return subraces.length > 0 ? subraces : [key];
  });

/** The race with this id (a subrace with its race's row under it), or the game's default one. Undefined in games without races. */
export const raceOf = (game: GameData, id?: string): RaceStats | undefined => {
  const { races = {}, defaultRace = "" } = game;
  const race = entryOf(races, id ?? "") ?? entryOf(races, defaultRace);
  return race && withParent(game, races, race);
};

/** The gender with this id, or the game's default one. Undefined in games without genders. */
export const genderOf = ({ genders = {}, defaultGender = "" }: GameData, id?: string): GenderData | undefined =>
  entryOf(genders, id ?? "") ?? entryOf(genders, defaultGender);

/** Each item `count` times, made anew. */
const itemsOf = (game: GameData, items: StartingItems = {}): Item[] => Object.entries(items).flatMap(([key, count]) => Array.from({ length: count }, () => createItem(game, key)));

/** What a new hero carries: the game's potions for everyone (if it has them), then the class's and the race's starting items. */
function startingItemsOf(game: GameData, classItems: StartingItems | undefined, race: RaceStats | undefined): Item[] {
  const { potionItem, starterPotions = 0 } = game;
  const forAll = potionItem === undefined ? [] : Array.from({ length: starterPotions }, () => createPotion(game, potionItem));
  return [...forAll, ...itemsOf(game, classItems), ...itemsOf(game, race?.startingItems)];
}

/** New level-1 character with full HP/MP, the class starter weapon and the starting items. Without `raceKey` or `genderKey`, the default ones. */
export function createCharacter(game: GameData, name: string, classKey: string, raceKey?: string, genderKey?: string): Character {
  const race = raceOf(game, raceKey);
  const gender = genderOf(game, genderKey);
  // What it carries isn't a stat: it stays out of the hero's.
  const { startingItems, ...cls } = lookup(game, "classes", classKey);
  const stats = withRace(cls, race);
  const hero: Character = {
    name,
    ...(race && { race: race.id }),
    ...(gender && { gender: gender.id }),
    stats,
    weapon: createWeapon(game, lookup(game, "starterWeapons", classKey)),
    spareWeapons: [],
    inventory: [],
    level: 1,
    hp: maxHp(game, stats, 1),
    mp: maxMp(game, stats, 1),
    xp: 0,
    gold: 0,
    defeatedEnemies: [],
  };
  return startingItemsOf(game, startingItems, race).reduce(receive, hero);
}

export function createEnemy(game: GameData, key: string): Enemy {
  const stats = lookup(game, "enemies", key);
  return { ...stats, attack: { ...stats.attack }, ...(stats.skills && { skills: [...stats.skills] }), id: key, maxHp: stats.hp, ...(stats.mp !== undefined && { maxMp: stats.mp }) };
}

export function takeDamage<T extends Character | Enemy>(target: T, damage: number): T {
  return { ...target, hp: Math.max(target.hp - damage, 0) };
}

/** Heals the hero by `amount` times the healing of their race, up to their max HP. */
export function heal(game: GameData, c: Character, amount: number): Character {
  const healed = Math.floor(amount * (raceOf(game, c.race)?.healing ?? 1));
  return { ...c, hp: Math.min(c.hp + healed, maxHp(game, c.stats, c.level)) };
}

/** Gives the hero back `amount` MP times the MP regen of their race, up to their max MP. */
export function restoreMp(game: GameData, c: Character, amount: number): Character {
  const restored = Math.floor(amount * (raceOf(game, c.race)?.mpRegen ?? 1));
  return { ...c, mp: Math.min(c.mp + restored, maxMp(game, c.stats, c.level)) };
}

/** Applies a potion's effect, rolling its dice. `hpRoll` and `mpRoll` are the rolled amounts before the caps. */
export function applyItem(game: GameData, c: Character, item: Potion, rng: Rng): { character: Character; hpRoll: number; mpRoll: number } {
  let character = c;
  let hpRoll = 0;
  let mpRoll = 0;
  if (item.effect.hp) {
    hpRoll = rollDice(rng, item.effect.hp);
    character = heal(game, character, hpRoll);
  }
  if (item.effect.mp) {
    mpRoll = rollDice(rng, item.effect.mp);
    character = restoreMp(game, character, mpRoll);
  }
  return { character, hpRoll, mpRoll };
}

/**
 * Adds XP and levels up as many times as needed.
 * Each level adds the extra max HP/MP to the current values, but does not refill them. No XP is kept at the last level.
 */
export function gainXp(game: GameData, c: Character, amount: number): Character {
  let { level, xp, hp, mp } = c;
  xp += amount;
  while (xp >= xpToNextLevel(game, level)) {
    xp -= xpToNextLevel(game, level);
    hp += maxHp(game, c.stats, level + 1) - maxHp(game, c.stats, level);
    mp += maxMp(game, c.stats, level + 1) - maxMp(game, c.stats, level);
    level += 1;
  }
  return { ...c, level, xp: level >= game.rules.maxLevel ? 0 : xp, hp, mp };
}

export function addDefeated(c: Character, enemyId: string): Character {
  if (c.defeatedEnemies.includes(enemyId)) return c;
  return { ...c, defeatedEnemies: [...c.defeatedEnemies, enemyId].toSorted() };
}

/** Titles the hero has earned. */
export const titlesOf = (game: GameData, c: Character): string[] =>
  Object.keys(game.titles).filter((key) => c.defeatedEnemies.includes(lookup(game, "titles", key)));

/** Whether a found or bought item is any good to the hero: a weapon has to be of its class, and one that isn't in the bag. */
export function canReceive(c: Character, item: Item): boolean {
  if (item.type !== "weapon") return true;
  return (item.class === undefined || item.class === c.stats.id) && ![c.weapon, ...c.spareWeapons].some((w) => w.id === item.id);
}

/** Puts an item in the bag, where its type goes. */
export const receive = (c: Character, item: Item): Character =>
  item.type === "weapon" ? { ...c, spareWeapons: [...c.spareWeapons, item] } : { ...c, inventory: [...c.inventory, item] };
