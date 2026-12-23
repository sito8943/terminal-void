// The Drowned Bell's content: a village under the tide. The numbers of the rules are in rules.ts.

import { dice, type CheckData, type ClassStats, type EnemyStats, type FeatureData, type Item, type ShopWeaponData, type Skill, type Spell, type Weapon } from "@terminal-void/engine";

// --- Weapons ---

export const WEAPONS = {
  gaff_harpoon: { id: "gaff_harpoon", damage: dice(1, 8) },
  barbed_harpoon: { id: "barbed_harpoon", damage: dice(1, 10) },
  whaling_iron: { id: "whaling_iron", damage: dice(2, 6), bonus: 1 },
  tin_lantern: { id: "tin_lantern", damage: dice(1, 4) },
  brass_lantern: { id: "brass_lantern", damage: dice(1, 6), spellBonus: 1 },
  storm_lantern: { id: "storm_lantern", damage: dice(1, 6), bonus: 1, spellBonus: 2 },
  // Legendary: the boss's reward, one per class.
  leviathan_tooth: { id: "leviathan_tooth", damage: dice(2, 8), bonus: 2, crit: 19, legendary: true },
  first_flame: { id: "first_flame", damage: dice(1, 8), bonus: 2, spellBonus: 3, legendary: true },
} satisfies Record<string, Weapon>;

export type WeaponKey = keyof typeof WEAPONS;

// --- Classes ---
// Only casters have MP. `armor`: AC from each level on.

export const CLASSES = {
  diver: { id: "diver", hitDie: 10, initiative: 2, armor: [[1, 14], [3, 15], [5, 16]], attackBonus: 1 },
  lampkeeper: { id: "lampkeeper", hitDie: 8, initiative: 2, armor: [[1, 13], [4, 14]], caster: true },
} satisfies Record<string, ClassStats>;

export type ClassKey = keyof typeof CLASSES;

export const CLASS_KEYS = Object.keys(CLASSES) as ClassKey[];

export const STARTER_WEAPONS: Record<ClassKey, WeaponKey> = { diver: "gaff_harpoon", lampkeeper: "tin_lantern" };

export const STARTER_POTIONS = 2;

export const POTION_ITEM = "salt_tonic" satisfies string;

export const LEGENDARY_WEAPONS: Record<ClassKey, WeaponKey> = { diver: "leviathan_tooth", lampkeeper: "first_flame" };

// --- Spells ---

export const SPELLS = {
  wick_flame: { id: "wick_flame", class: "lampkeeper", level: 1, target: "enemy", cost: 0, roll: "attack", power: dice(1, 8, 1), cantrip: true, fire: true },
  lantern_ward: { id: "lantern_ward", class: "lampkeeper", level: 1, target: "self", cost: 2, roll: "none", reaction: true, shield: { ac: 4 } },
  tide_lullaby: { id: "tide_lullaby", class: "lampkeeper", level: 2, target: "enemy", cost: 2, roll: "wis", status: "asleep" },
  beacon_burst: { id: "beacon_burst", class: "lampkeeper", level: 3, target: "enemies", cost: 4, roll: "dex", power: dice(3, 6), fire: true },
} satisfies Record<string, Spell>;

export type SpellKey = keyof typeof SPELLS;

export const SPELL_KEYS = Object.keys(SPELLS) as SpellKey[];

// --- Skills ---

export const SKILLS = {
  // Two blocks: heals, and the next attack has advantage.
  deep_breath: { id: "deep_breath", class: "diver", level: 1, target: "self", cost: "bonus", uses: 2, effects: [{ do: "heal", dice: dice(1, 6), perLevel: 1 }, { do: "aim" }] },
  // Two passive blocks: crits more often, and hits harder what is already hurt.
  barbed_point: { id: "barbed_point", class: "diver", level: 2, target: "self", cost: "passive", effects: [{ do: "critFrom", roll: 19 }, { do: "extraDamage", dice: dice(1, 4), when: "wounded", oncePerTurn: true }] },
  twin_thrust: { id: "twin_thrust", class: "diver", level: 4, target: "self", cost: "passive", effects: [{ do: "attacks", count: 2 }] },
} satisfies Record<string, Skill>;

export type SkillKey = keyof typeof SKILLS;

export const SKILL_KEYS = Object.keys(SKILLS) as SkillKey[];

// --- Items ---

export const ITEMS = {
  salt_tonic: { id: "salt_tonic", type: "potion", effect: { hp: dice(1, 8, 4) } },
  // HP and MP at once.
  ember_rum: { id: "ember_rum", type: "potion", effect: { hp: dice(1, 6, 2), mp: dice(1, 6, 3) } },
} satisfies Record<string, Item>;

export type ItemKey = keyof typeof ITEMS;

// --- Enemies ---

export const ENEMIES = {
  reef_crab: { hp: 8, ac: 12, initiative: 0, attack: { bonus: 3, damage: dice(1, 4, 1), count: 1 }, saves: { dex: 0, con: 2, wis: -1 }, xpReward: 25, goldReward: 3 },
  // Small, and they come in shoals.
  needle_fish: { hp: 5, ac: 12, initiative: 3, attack: { bonus: 3, damage: dice(1, 4), count: 1 }, saves: { dex: 2, con: -1, wis: -2 }, xpReward: 20, goldReward: 2 },
  drowned_sailor: { hp: 14, ac: 12, initiative: 0, attack: { bonus: 4, damage: dice(1, 6, 2), count: 1 }, saves: { dex: 0, con: 2, wis: 0 }, sleepless: true, xpReward: 60, goldReward: 9 },
  kelp_strangler: { hp: 30, ac: 12, initiative: 1, attack: { bonus: 4, damage: dice(1, 6, 1), count: 2 }, saves: { dex: 1, con: 2, wis: -1 }, xpReward: 120, goldReward: 18 },
  // The boss: below half its HP it rings for two sailors, once.
  sexton: { hp: 50, ac: 13, initiative: 1, attack: { bonus: 5, damage: dice(1, 8, 1), count: 2 }, saves: { dex: 1, con: 3, wis: 2 }, sleepless: true, boss: true, summons: { below: 0.5, enemies: ["drowned_sailor", "drowned_sailor"] }, xpReward: 300, goldReward: 120 },
} satisfies Record<string, EnemyStats>;

export type EnemyKey = keyof typeof ENEMIES;

export const ENEMY_KEYS = Object.keys(ENEMIES) as EnemyKey[];

// --- Titles ---

export const TITLES = { bell_silencer: "sexton" } satisfies Record<string, EnemyKey>;

export type TitleKey = keyof typeof TITLES;

// --- Shop ---

export const SHOP_ITEMS = { salt_tonic: 12, ember_rum: 28 } satisfies Partial<Record<ItemKey, number>>;

export const SHOP_WEAPONS = {
  barbed_harpoon: { price: 40, class: "diver" },
  whaling_iron: { price: 120, class: "diver" },
  brass_lantern: { price: 40, class: "lampkeeper" },
  storm_lantern: { price: 120, class: "lampkeeper" },
} satisfies Partial<Record<WeaponKey, ShopWeaponData & { class: ClassKey }>>;

export const STARTER_WEAPON_VALUES = { gaff_harpoon: 20, tin_lantern: 20 } satisfies Partial<Record<WeaponKey, number>>;

// --- Checks ---
// `sneak` and `spot` are asked for by the rules, so every game has them.

export const CHECKS = {
  sneak: { expert: "lampkeeper", target: 12 }, // hood the light and slip past
  spot: { expert: "diver", target: 12 }, // feel the water move before an ambush
  salvage: { expert: "diver", target: 12 }, // pry open a wreck
  kindle: { expert: "lampkeeper", target: 12 }, // relight a shrine lamp
} satisfies Record<string, CheckData & { expert: ClassKey }>;

// --- What there is to try in a room ---

export const FEATURES = {
  // Can be tried again; a slip cuts your hands.
  wreck: { check: "salvage", retry: true, hurt: { sides: 4 }, rewards: [{ do: "loot", item: "ember_rum", itemFrom: 13, gold: dice(3, 6, 8) }] },
  // One try: MP for the lampkeeper, XP for the diver.
  vigil_lamp: { check: "kindle", rewards: [{ do: "mana", sides: 6, only: "casters" }, { do: "xp", share: 1 / 4, only: "others" }] },
} satisfies Record<string, FeatureData>;

export type FeatureKey = keyof typeof FEATURES;
