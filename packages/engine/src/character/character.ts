// Character and enemy helpers (port of models/*.py). All functions return new objects.

import {
  CLASSES,
  ENEMIES,
  ITEMS,
  STARTER_POTIONS,
  STARTER_WEAPONS,
  WEAPONS,
  type ClassKey,
  type EnemyKey,
} from "../data";
import { line, msg } from "../messages/utils";
import { NAME_MIN_LENGTH, NAME_PATTERN } from "./constants";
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
  return { ...rest, effect: { ...effect } };
}

export function createWeapon(key: keyof typeof WEAPONS): Weapon {
  return { ...WEAPONS[key] };
}

/** New level-1 character with full HP/MP, the class starter weapon and starter potions. */
export function createCharacter(name: string, classKey: ClassKey): Character {
  const stats: ClassStats = { ...CLASSES[classKey] };
  return {
    name,
    stats,
    weapon: createWeapon(STARTER_WEAPONS[classKey]),
    inventory: Array.from({ length: STARTER_POTIONS }, () => createItem("potion")),
    level: 1,
    hp: maxHp(stats, 1),
    mp: maxMp(stats, 1),
    xp: 0,
    gold: 0,
    defeatedEnemies: [],
  };
}

export function createEnemy(key: EnemyKey, level = 1): Enemy {
  const t = ENEMIES[key];
  return {
    id: key,
    stats: { ...t.stats },
    weapon: createWeapon(t.weapon),
    level,
    hp: maxHp(t.stats, level),
    xpReward: t.xpReward + Math.floor(xpToNextLevel(level) / 3),
    goldReward: t.goldReward,
  };
}

/** Attack damage: attack power + weapon damage. (Defense is not applied, same as the Python game.) */
export function damageOf(attacker: Character | Enemy): number {
  return attackPower(attacker.stats, attacker.level) + attacker.weapon.damage;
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

/** Applies an item's effect (potions only). */
export function applyItem(c: Character, item: Item): Character {
  let next = c;
  if (item.effect.hp) next = heal(next, item.effect.hp);
  if (item.effect.mp) next = restoreMp(next, item.effect.mp);
  return next;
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
