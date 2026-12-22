// Character and enemy helpers (port of models/*.py). All functions return new objects.

import {
  CLASSES,
  ENEMIES,
  ITEMS,
  LEGENDARY_WEAPONS,
  STARTER_POTIONS,
  STARTER_WEAPONS,
  TITLES,
  WEAPONS,
  type ClassKey,
  type EnemyKey,
  type EnemyTemplate,
  type TitleKey,
} from "../data";
import { line, msg } from "../messages/utils";
import { NAME_MIN_LENGTH, NAME_PATTERN } from "./constants";
import { rollDice } from "../dice";
import type { Rng } from "../rng";
import { attackPower, maxHp, maxMp, xpToNextLevel } from "../stats";
import type { Character, ClassStats, Enemy, Item, Message, Weapon } from "../types";

/** Returns the first validation error for a character name, or null when valid. */
export function validateName(name: string): Message | null {
  if (!name) return line("error.nameEmpty", "error");
  if (name.length < NAME_MIN_LENGTH) return msg("error.nameShort", { min: NAME_MIN_LENGTH }, "error");
  if (!NAME_PATTERN.test(name)) return line("error.nameLetters", "error");
  return null;
}

export function createItem(key: keyof typeof ITEMS): Item {
  const { effect, ...rest } = ITEMS[key];
  return { ...rest, effect: { hp: { ...effect.hp } } };
}

export function createWeapon(key: keyof typeof WEAPONS): Weapon {
  const w: Weapon = WEAPONS[key];
  return { ...w, damage: { ...w.damage } };
}

/** New level-1 character with full HP/MP, the class starter weapon and starter potions. */
export function createCharacter(name: string, classKey: ClassKey): Character {
  const stats: ClassStats = { ...CLASSES[classKey] };
  return {
    name,
    stats,
    weapon: createWeapon(STARTER_WEAPONS[classKey]),
    spareWeapons: [],
    inventory: Array.from({ length: STARTER_POTIONS }, () => createItem("potion")),
    level: 1,
    hp: maxHp(stats, 1),
    mp: maxMp(stats, 1),
    xp: 0,
    gold: 0,
    defeatedEnemies: [],
  };
}

/** `hpShare`: part of its normal HP (the ones a boss raises have less). */
export function createEnemy(key: EnemyKey, level = 1, hpShare = 1): Enemy {
  const t: EnemyTemplate = ENEMIES[key];
  const stats: ClassStats = { ...t.stats, hp: Math.round(t.stats.hp * hpShare), hpMultiplier: t.stats.hpMultiplier * hpShare };
  return {
    id: key,
    stats,
    weapon: createWeapon(t.weapon),
    level,
    hp: maxHp(stats, level),
    xpReward: t.xpReward + Math.floor(xpToNextLevel(level) / 3),
    goldReward: t.goldReward,
    ...(t.regenerates && { regenerates: t.regenerates }),
    ...(t.boss && { boss: true }),
  };
}

/**
 * Attack damage: attack power + weapon dice. A critical hit rolls the weapon dice twice as hard
 * (the roll is doubled, attack power is not).
 */
export function rollDamage(attacker: Character | Enemy, rng: Rng, multiplier = 1): { damage: number; weaponRoll: number } {
  const weaponRoll = rollDice(rng, attacker.weapon.damage) * multiplier;
  return { damage: attackPower(attacker.stats, attacker.level) + weaponRoll, weaponRoll };
}

export function takeDamage<T extends Character | Enemy>(target: T, damage: number): T {
  return { ...target, hp: Math.max(target.hp - damage, 0) };
}

export function heal<T extends Character | Enemy>(target: T, amount: number): T {
  return { ...target, hp: Math.min(target.hp + amount, maxHp(target.stats, target.level)) };
}

export function restoreMp(c: Character, amount: number): Character {
  return { ...c, mp: Math.min(c.mp + amount, maxMp(c.stats, c.level)) };
}

/** Applies an item's effect (potions only), rolling its dice. `hpRoll` is the rolled amount before the max-HP cap. */
export function applyItem(c: Character, item: Item, rng: Rng): { character: Character; hpRoll: number } {
  let character = c;
  let hpRoll = 0;
  if (item.effect.hp) {
    hpRoll = rollDice(rng, item.effect.hp);
    character = heal(character, hpRoll);
  }
  if (item.effect.mp) character = restoreMp(character, rollDice(rng, item.effect.mp));
  return { character, hpRoll };
}

/**
 * Adds XP and levels up as many times as needed.
 * Each level adds the extra max HP/MP to the current values, but does not refill them.
 */
export function gainXp(c: Character, amount: number): Character {
  let { level, xp, hp, mp } = c;
  xp += amount;
  while (xp >= xpToNextLevel(level)) {
    xp -= xpToNextLevel(level);
    hp += maxHp(c.stats, level + 1) - maxHp(c.stats, level);
    mp += maxMp(c.stats, level + 1) - maxMp(c.stats, level);
    level += 1;
  }
  return { ...c, level, xp, hp, mp };
}

export function addDefeated(c: Character, enemyId: string): Character {
  if (c.defeatedEnemies.includes(enemyId)) return c;
  return { ...c, defeatedEnemies: [...c.defeatedEnemies, enemyId].sort() };
}

/** Titles the hero has earned. */
export const titlesOf = (c: Character): TitleKey[] =>
  (Object.keys(TITLES) as TitleKey[]).filter((key) => c.defeatedEnemies.includes(TITLES[key]));

/** Puts the class's legendary weapon in the bag. Null if the hero already has it (or its class has none). */
export function winLegendary(c: Character): { character: Character; weapon: Weapon } | null {
  const key = (LEGENDARY_WEAPONS as Record<string, keyof typeof WEAPONS | undefined>)[c.stats.id];
  if (!key || [c.weapon, ...c.spareWeapons].some((w) => w.id === key)) return null;
  const weapon = createWeapon(key);
  return { character: { ...c, spareWeapons: [...c.spareWeapons, weapon] }, weapon };
}
