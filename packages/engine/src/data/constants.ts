// Game data (port of prefabs/*.py). Balance values are kept 1:1 with the Python midterm.

import type { ClassStats, Item, Weapon } from "../types";
import type { EnemyTemplate, EventKind } from "./types";
import { baseStats } from "./utils";

// --- Weapons ---

export const WEAPONS = {
  unarmed: { id: "unarmed", damage: 1 },
  dagger: { id: "dagger", damage: 3 },
  sword: { id: "sword", damage: 5 },
  bow: { id: "bow", damage: 4 },
  staff: { id: "staff", damage: 3 },
  axe: { id: "axe", damage: 7 },
  war_hammer: { id: "war_hammer", damage: 10 },
} as const satisfies Record<string, Weapon>;

export type WeaponKey = keyof typeof WEAPONS;

// --- Classes ---
// MP is hidden for now (used by casters in roadmap step 6).

export const CLASSES = {
  warrior: baseStats({
    id: "warrior", hp: 100, mp: 20, atk: 10, defense: 2,
    hpMultiplier: 2, mpMultiplier: 0.5, atkMultiplier: 1, defenseMultiplier: 0.8,
  }),
  hunter: baseStats({
    id: "hunter", hp: 80, mp: 30, atk: 11, defense: 1,
    hpMultiplier: 1.2, mpMultiplier: 0.8, atkMultiplier: 1.2, defenseMultiplier: 0.4,
  }),
  rogue: baseStats({
    id: "rogue", hp: 75, mp: 40, atk: 12, defense: 0,
    hpMultiplier: 0.8, mpMultiplier: 0.8, atkMultiplier: 1.5, defenseMultiplier: 0.2,
  }),
} satisfies Record<string, ClassStats>;

export type ClassKey = keyof typeof CLASSES;

export const CLASS_KEYS = Object.keys(CLASSES) as ClassKey[];

export const STARTER_WEAPONS: Record<ClassKey, WeaponKey> = {
  warrior: "sword",
  hunter: "bow",
  rogue: "dagger",
};

export const STARTER_POTIONS = 2;

// --- Items ---

export const ITEMS = {
  potion: { id: "potion", type: "potion", effect: { hp: 30 } },
} as const satisfies Record<string, Item>;

export type ItemKey = keyof typeof ITEMS;

// --- Enemies ---

export const ENEMIES = {
  slime: {
    weapon: "unarmed", xpReward: 5, goldReward: 2,
    stats: baseStats({ id: "slime", hp: 40, mp: 0, atk: 4, defense: 1 }),
  },
  goblin: {
    weapon: "dagger", xpReward: 10, goldReward: 5,
    stats: baseStats({ id: "goblin", hp: 60, mp: 10, atk: 10, defense: 3 }),
  },
  wolf: {
    weapon: "unarmed", xpReward: 12, goldReward: 3,
    stats: baseStats({ id: "wolf", hp: 70, mp: 0, atk: 14, defense: 2 }),
  },
  orc: {
    weapon: "axe", xpReward: 25, goldReward: 15,
    stats: baseStats({ id: "orc", hp: 120, mp: 0, atk: 18, defense: 6, hpMultiplier: 1.5 }),
  },
} satisfies Record<string, EnemyTemplate>;

export type EnemyKey = keyof typeof ENEMIES;

export const ENEMY_KEYS = Object.keys(ENEMIES) as EnemyKey[];

// --- Shop ---
// The shop only offers weapons better than the one the player has.

export const SHOP_ITEMS: Partial<Record<ItemKey, number>> = { potion: 15 };

export const SHOP_WEAPONS: Partial<Record<WeaponKey, number>> = {
  sword: 40,
  axe: 80,
  war_hammer: 150,
};

// --- Dice 🎲 (roadmap step 1) ---

/** Explore: one d20, each event covers rolls up to its max (inclusive). Keeps ~65% fights like the Python game. */
export const EXPLORE_TABLE: ReadonlyArray<readonly [EventKind, number]> = [
  ["surprise", 1], // 5%: ambush, the enemy strikes before initiative
  ["battle", 13], // 60%
  ["nothing", 18], // 25%
  ["treasure", 20], // 10%
];

/** Treasure gold: 3d6+2 → 5–20, same range as the Python game but centered. */
export const TREASURE_DICE = { count: 3, sides: 6, bonus: 2 } as const;

/** Attack d20: 1 always misses, 20 is a critical hit (can't be dodged). */
export const FUMBLE_ROLL = 1;
export const CRIT_ROLL = 20;
export const CRIT_MULTIPLIER = 2;

/** Dodge: target rolls d20 + DEF; dodges at this total or more (DEF 0 → 5%, DEF 2 → 15%, DEF 6 → 35%). */
export const DODGE_TARGET = 20;

/** Flee: d20 at this or more escapes (50%, same as the Python game). */
export const FLEE_TARGET = 11;

// --- Battle ---

export const VICTORY_HEAL = 0.1;
