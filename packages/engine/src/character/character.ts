// Character and enemy helpers. All functions return new objects.

import { entryOf, lookup, type GameData } from "../game-data";
import { line, msg } from "../messages/utils";
import { withRace } from "./utils";
import { NAME_MIN_LENGTH, NAME_PATTERN } from "./constants";
import { rollDice } from "../dice";
import type { Rng } from "../rng";
import { maxHp, maxMp, xpToNextLevel } from "../stats";
import type { Character, Enemy, GenderData, Item, Message, RaceStats, Weapon } from "../types";

/** Returns the first validation error for a character name, or null when valid. */
export function validateName(name: string): Message | null {
  if (!name) return line("error.nameEmpty", "error");
  if (name.length < NAME_MIN_LENGTH) return msg("error.nameShort", { min: NAME_MIN_LENGTH }, "error");
  if (!NAME_PATTERN.test(name)) return line("error.nameLetters", "error");
  return null;
}

export function createItem(game: GameData, key: string): Item {
  const { effect, ...rest } = lookup(game, "items", key);
  const { hp, mp } = effect;
  return { ...rest, effect: { ...(hp && { hp: { ...hp } }), ...(mp && { mp: { ...mp } }) } };
}

export function createWeapon(game: GameData, key: string): Weapon {
  const w = lookup(game, "weapons", key);
  return { ...w, damage: { ...w.damage } };
}

/** The race with this id, or the game's default one. Undefined in games without races. */
export const raceOf = ({ races = {}, defaultRace = "" }: GameData, id?: string): RaceStats | undefined =>
  entryOf(races, id ?? "") ?? entryOf(races, defaultRace);

/** The gender with this id, or the game's default one. Undefined in games without genders. */
export const genderOf = ({ genders = {}, defaultGender = "" }: GameData, id?: string): GenderData | undefined =>
  entryOf(genders, id ?? "") ?? entryOf(genders, defaultGender);

/** New level-1 character with full HP/MP, the class starter weapon and starter potions. Without `raceKey` or `genderKey`, the default ones. */
export function createCharacter(game: GameData, name: string, classKey: string, raceKey?: string, genderKey?: string): Character {
  const race = raceOf(game, raceKey);
  const gender = genderOf(game, genderKey);
  const stats = withRace(lookup(game, "classes", classKey), race);
  return {
    name,
    ...(race && { race: race.id }),
    ...(gender && { gender: gender.id }),
    stats,
    weapon: createWeapon(game, lookup(game, "starterWeapons", classKey)),
    spareWeapons: [],
    inventory: Array.from({ length: game.starterPotions }, () => createItem(game, game.potionItem)),
    level: 1,
    hp: maxHp(game, stats, 1),
    mp: maxMp(game, stats, 1),
    xp: 0,
    gold: 0,
    defeatedEnemies: [],
  };
}

export function createEnemy(game: GameData, key: string): Enemy {
  const stats = lookup(game, "enemies", key);
  const summons = stats.summons && { summons: { ...stats.summons, enemies: [...stats.summons.enemies] } };
  return { ...stats, attack: { ...stats.attack }, saves: { ...stats.saves }, ...summons, id: key, maxHp: stats.hp };
}

export function takeDamage<T extends Character | Enemy>(target: T, damage: number): T {
  return { ...target, hp: Math.max(target.hp - damage, 0) };
}

export function heal(game: GameData, c: Character, amount: number): Character {
  return { ...c, hp: Math.min(c.hp + amount, maxHp(game, c.stats, c.level)) };
}

export function restoreMp(game: GameData, c: Character, amount: number): Character {
  return { ...c, mp: Math.min(c.mp + amount, maxMp(game, c.stats, c.level)) };
}

/** Applies an item's effect (potions only), rolling its dice. `hpRoll` and `mpRoll` are the rolled amounts before the caps. */
export function applyItem(game: GameData, c: Character, item: Item, rng: Rng): { character: Character; hpRoll: number; mpRoll: number } {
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
  return { ...c, defeatedEnemies: [...c.defeatedEnemies, enemyId].sort() };
}

/** Titles the hero has earned. */
export const titlesOf = (game: GameData, c: Character): string[] =>
  Object.keys(game.titles).filter((key) => c.defeatedEnemies.includes(lookup(game, "titles", key)));

/** Puts the class's legendary weapon in the bag. Null if the hero already has it (or its class has none). */
export function winLegendary(game: GameData, c: Character): { character: Character; weapon: Weapon } | null {
  const key = entryOf(game.legendaryWeapons, c.stats.id);
  if (!key || [c.weapon, ...c.spareWeapons].some((w) => w.id === key)) return null;
  const weapon = createWeapon(game, key);
  return { character: { ...c, spareWeapons: [...c.spareWeapons, weapon] }, weapon };
}
