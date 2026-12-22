// Game data (port of prefabs/*.py). Balance values started 1:1 with the Python midterm;
// changes are noted next to each value.

import type { ClassStats, Item, Weapon } from "../types";
import type { EnemyTemplate, EventKind } from "./types";
import { dice, flat } from "../dice/dice";
import { baseStats, enemyStats } from "./utils";

// --- Weapons ---

export const WEAPONS = {
  // Averages ≈ the Python flat damage (+0.5), so balance stays close.
  unarmed: { id: "unarmed", damage: flat(1) },
  rusty_knife: { id: "rusty_knife", damage: dice(1, 4, 1) }, // goblins: a dagger without the bonus DEF
  sword: { id: "sword", damage: dice(1, 8, 1) }, // 2–9 (was 5)
  staff: { id: "staff", damage: dice(1, 4, 1) }, // 2–5 (was 3)
  axe: { id: "axe", damage: dice(1, 10, 2) }, // 3–12 (was 7)
  war_hammer: { id: "war_hammer", damage: dice(2, 8, 1) }, // 3–17 (was 10)
  // Hunter: easier critical hits.
  bow: { id: "bow", damage: dice(1, 8, 2), crit: 17 }, // 3–10 (was 4)
  longbow: { id: "longbow", damage: dice(2, 6, 4), crit: 17 },
  crossbow: { id: "crossbow", damage: dice(2, 10, 6), crit: 16 },
  // Rogue: harder to hit.
  dagger: { id: "dagger", damage: dice(1, 4, 1), defense: 4 }, // 2–5 (was 3)
  twin_daggers: { id: "twin_daggers", damage: dice(2, 4, 2), defense: 5 },
  shadow_blade: { id: "shadow_blade", damage: dice(2, 6, 3), defense: 6 },
} satisfies Record<string, Weapon>;

export type WeaponKey = keyof typeof WEAPONS;

// --- Classes ---
// MP is hidden for now (used by casters in roadmap step 5).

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
  potion: { id: "potion", type: "potion", effect: { hp: dice(4, 6, 16) } }, // 20–40 (was 30)
} satisfies Record<string, Item>;

export type ItemKey = keyof typeof ITEMS;

// --- Enemies ---
// The orc is softer than in Python (120 HP, 18 ATK, 6 DEF): it could not be beaten (roadmap step 4.0.5).

export const ENEMIES = {
  slime: {
    weapon: "unarmed", xpReward: 5, goldReward: 2,
    stats: enemyStats({ id: "slime", hp: 40, mp: 0, atk: 4, defense: 1 }),
  },
  goblin: {
    weapon: "rusty_knife", xpReward: 10, goldReward: 5,
    stats: enemyStats({ id: "goblin", hp: 60, mp: 10, atk: 10, defense: 3 }),
  },
  wolf: {
    weapon: "unarmed", xpReward: 12, goldReward: 3,
    stats: enemyStats({ id: "wolf", hp: 70, mp: 0, atk: 14, defense: 2 }),
  },
  orc: {
    weapon: "axe", xpReward: 25, goldReward: 15,
    stats: enemyStats({ id: "orc", hp: 90, mp: 0, atk: 12, defense: 3, hpMultiplier: 1.5 }),
  },
} satisfies Record<string, EnemyTemplate>;

export type EnemyKey = keyof typeof ENEMIES;

export const ENEMY_KEYS = Object.keys(ENEMIES) as EnemyKey[];

/** Share of its HP each enemy has, by group size: every enemy standing strikes each round. */
export const GROUP_HP: Readonly<Record<number, number>> = { 1: 1, 2: 0.45, 3: 0.25 };

// --- Shop ---
// The shop only offers weapons that cost more than the one the player has (starter weapons may have no price).

export const SHOP_ITEMS: Partial<Record<ItemKey, number>> = { potion: 15 };

/** `class`: only sold to that class. */
export const SHOP_WEAPONS: Partial<Record<WeaponKey, { price: number; class?: ClassKey }>> = {
  sword: { price: 40 },
  axe: { price: 80 },
  war_hammer: { price: 150 },
  longbow: { price: 80, class: "hunter" },
  crossbow: { price: 150, class: "hunter" },
  twin_daggers: { price: 80, class: "rogue" },
  shadow_blade: { price: 150, class: "rogue" },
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
export const TREASURE_DICE = dice(3, 6, 2);

/** Attack d20: 1 always misses, 20 is a critical hit (weapon dice ×2, can't be dodged). Weapons may crit earlier. */
export const FUMBLE_ROLL = 1;
export const CRIT_ROLL = 20;
export const CRIT_MULTIPLIER = 2;

/** Dodge: target rolls d20 + DEF; dodges at this total or more (DEF 0 → 5%, DEF 2 → 15%, DEF 3 → 20%). */
export const DODGE_TARGET = 20;

/** Flee: d20 at this or more escapes (50%, same as the Python game). */
export const FLEE_TARGET = 11;

// --- Defeat ---

/** Share of the gold lost when defeated (rounded down). The hero still wakes up fully healed. */
export const DEFEAT_GOLD_LOSS = 0.5;

// --- Rest (roadmap step 2) ---

/**
 * Watch roll d20 each rest turn: ambushed at or below REST_AMBUSH_BASE + turns already rested,
 * capped at REST_AMBUSH_CAP. 1st turn 1–3 (15%), 2nd 1–4 (20%) … up to 1–10 (50%).
 */
export const REST_AMBUSH_BASE = 3;
export const REST_AMBUSH_CAP = 10;

/** Natural 20 on the watch roll: perfect sleep, full HP. */
export const REST_PERFECT_ROLL = 20;

/** Healing after a calm rest: (level + REST_HEAL_EXTRA_DICE) d REST_HEAL_SIDES. Level 1 → 4d8 (4–32). */
export const REST_HEAL_EXTRA_DICE = 3;
export const REST_HEAL_SIDES = 8;
