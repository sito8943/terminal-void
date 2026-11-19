// Game data (port of prefabs/*.py). Balance values are kept 1:1 with the Python midterm.

import type { ClassStats, Item, Weapon } from "../types";

const baseStats = (s: Partial<ClassStats> & Pick<ClassStats, "name">): ClassStats => ({
  hp: 100,
  mp: 50,
  atk: 10,
  defense: 5,
  hpMultiplier: 1,
  mpMultiplier: 1,
  atkMultiplier: 1,
  defenseMultiplier: 1,
  ...s,
});

// --- Weapons ---

export const WEAPONS = {
  unarmed: { name: "Unarmed", damage: 1 },
  dagger: { name: "Dagger", damage: 3 },
  sword: { name: "Sword", damage: 5 },
  bow: { name: "Bow", damage: 4 },
  staff: { name: "Staff", damage: 3 },
  axe: { name: "Axe", damage: 7 },
  war_hammer: { name: "War Hammer", damage: 10 },
} as const satisfies Record<string, Weapon>;

export type WeaponKey = keyof typeof WEAPONS;

// --- Classes ---
// MP is hidden for now (used by casters in roadmap step 6).

export const CLASSES = {
  warrior: baseStats({
    name: "Warrior", hp: 100, mp: 20, atk: 10, defense: 2,
    hpMultiplier: 2, mpMultiplier: 0.5, atkMultiplier: 1, defenseMultiplier: 0.8,
  }),
  hunter: baseStats({
    name: "Hunter", hp: 80, mp: 30, atk: 11, defense: 1,
    hpMultiplier: 1.2, mpMultiplier: 0.8, atkMultiplier: 1.2, defenseMultiplier: 0.4,
  }),
  rogue: baseStats({
    name: "Rogue", hp: 75, mp: 40, atk: 12, defense: 0,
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
  potion: { name: "Potion", description: "Restores 30 HP.", type: "potion", effect: { hp: 30 } },
} as const satisfies Record<string, Item>;

export type ItemKey = keyof typeof ITEMS;

// --- Enemies ---

export interface EnemyTemplate {
  name: string;
  weapon: WeaponKey;
  xpReward: number;
  goldReward: number;
  stats: ClassStats;
}

export const ENEMIES = {
  slime: {
    name: "Slime", weapon: "unarmed", xpReward: 5, goldReward: 2,
    stats: baseStats({ name: "Slime", hp: 40, mp: 0, atk: 4, defense: 1 }),
  },
  goblin: {
    name: "Goblin", weapon: "dagger", xpReward: 10, goldReward: 5,
    stats: baseStats({ name: "Goblin", hp: 60, mp: 10, atk: 10, defense: 3 }),
  },
  wolf: {
    name: "Wolf", weapon: "unarmed", xpReward: 12, goldReward: 3,
    stats: baseStats({ name: "Wolf", hp: 70, mp: 0, atk: 14, defense: 2 }),
  },
  orc: {
    name: "Orc", weapon: "axe", xpReward: 25, goldReward: 15,
    stats: baseStats({ name: "Orc", hp: 120, mp: 0, atk: 18, defense: 6, hpMultiplier: 1.5 }),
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

// --- Exploration events ---

export type EventKind = "battle" | "nothing" | "treasure";

/** Chance (in %) of each event when exploring. Must add up to 100. Order matters for the roll. */
export const EVENT_CHANCES: ReadonlyArray<[EventKind, number]> = [
  ["battle", 65],
  ["nothing", 25],
  ["treasure", 10],
];

export const EVENT_STORIES: Record<EventKind, readonly string[]> = {
  battle: ["A shadow moves between the lines of code...", "Something hostile blocks your path."],
  treasure: ["Your foot hits something hard in the void...", "It's a hidden treasure chest!"],
  nothing: [
    "You walk into the terminal void...",
    "The air smells like burnt circuits.",
    "Nothing happens. For now.",
  ],
};

export const TREASURE_GOLD: readonly [number, number] = [5, 20];

// --- Battle ---

export const FLEE_CHANCE = 0.5;
export const VICTORY_HEAL = 0.1;
