// Game data. The scale is the one of the D&D SRD 5.2.1 (CC-BY-4.0, see README): HP, AC, attack bonuses, damage dice and XP.
// What the SRD doesn't have, or we changed, says so next to it.

import type { ClassStats, EnemyStats, Item, Skill, Spell, Weapon } from "../types";
import type { EventKind } from "./types";
import { dice } from "../dice/dice";

// --- Weapons ---
// `bonus` (+1, +2, +3) is added to attack and damage rolls, as in D&D magic weapons. The hero's own bonuses are apart (see stats.ts).

export const WEAPONS = {
  sword: { id: "sword", damage: dice(1, 8) },
  axe: { id: "axe", damage: dice(1, 10) },
  war_hammer: { id: "war_hammer", damage: dice(1, 10), bonus: 1 },
  bow: { id: "bow", damage: dice(1, 6) },
  longbow: { id: "longbow", damage: dice(1, 8) },
  crossbow: { id: "crossbow", damage: dice(1, 10), bonus: 1 },
  dagger: { id: "dagger", damage: dice(1, 4) },
  twin_daggers: { id: "twin_daggers", damage: dice(2, 4) }, // ours
  shadow_blade: { id: "shadow_blade", damage: dice(2, 4), bonus: 1 }, // ours
  staff: { id: "staff", damage: dice(1, 6) },
  ember_staff: { id: "ember_staff", damage: dice(1, 6), spellBonus: 1 }, // ours
  void_staff: { id: "void_staff", damage: dice(1, 6), bonus: 1, spellBonus: 2 }, // ours
  // Legendary: the boss's reward, one per class. Names from the SRD, our numbers.
  vorpal_sword: { id: "vorpal_sword", damage: dice(1, 10), bonus: 3, crit: 18, legendary: true },
  oathbow: { id: "oathbow", damage: dice(1, 12), bonus: 3, crit: 19, legendary: true },
  venom_dagger: { id: "venom_dagger", damage: dice(3, 6), bonus: 2, legendary: true },
  magi_staff: { id: "magi_staff", damage: dice(1, 6), bonus: 2, spellBonus: 3, legendary: true },
} satisfies Record<string, Weapon>;

export type WeaponKey = keyof typeof WEAPONS;

// --- Classes ---
// Only casters (classes with SPELLS) have MP; the UI hides it for the rest. `armor`: AC from each level on.

export const CLASSES = {
  warrior: { id: "warrior", hitDie: 10, initiative: 1, armor: [[1, 17], [5, 19]] }, // Fighter; includes the Defense style (+1)
  hunter: { id: "hunter", hitDie: 10, initiative: 3, armor: [[1, 14], [5, 16]], attackBonus: 2 }, // Ranger with the Archery style
  rogue: { id: "rogue", hitDie: 8, initiative: 3, armor: [[1, 14], [4, 15], [5, 16], [8, 17]] },
  mage: { id: "mage", hitDie: 6, initiative: 2, armor: [[1, 15]], caster: true }, // Wizard with Mage Armor on
} satisfies Record<string, ClassStats>;

/** Constitution bonus of every hero, added to each level's HP. */
export const CON_BONUS = 2;

/** [from this level, bonus]: the class's main ability, added to attacks and damage. */
export const ABILITY_BONUS = [[1, 3], [4, 4], [8, 5]] as const;

/** [from this level, bonus]: added to attacks and spells. */
export const PROFICIENCY = [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]] as const;

export const MAX_LEVEL = 20;

/** Total XP to be each level (index 0 = level 1). */
export const XP_TABLE = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
] as const;

/** Ours: a hero needs this share of the SRD's XP, because walking alone there are no quests, only fights. */
export const XP_SHARE = 1 / 3;

/** Ours: MP instead of spell slots. Max MP at each level (index 0 = level 1). */
export const MP_TABLE = [4, 6, 14, 17, 27, 32, 38, 44, 57, 64, 73, 73, 83, 83, 94, 94, 107, 114, 123, 133] as const;

export type ClassKey = keyof typeof CLASSES;

export const CLASS_KEYS = Object.keys(CLASSES) as ClassKey[];

export const STARTER_WEAPONS: Record<ClassKey, WeaponKey> = {
  warrior: "sword",
  hunter: "bow",
  rogue: "dagger",
  mage: "staff",
};

export const STARTER_POTIONS = 2;

/** What each class wins from a boss. */
export const LEGENDARY_WEAPONS: Record<ClassKey, WeaponKey> = {
  warrior: "vorpal_sword",
  hunter: "oathbow",
  rogue: "venom_dagger",
  mage: "magi_staff",
};

// --- Spells ---
// Wizard spells of the SRD, learned at the level a wizard could cast them. MP costs are ours, and so is who gets hit:
// there are no distances, so an area reaches every enemy or the first `maxTargets`.

export const SPELLS = {
  firebolt: { id: "firebolt", class: "mage", level: 1, target: "enemy", cost: 0, roll: "attack", power: dice(1, 10), cantrip: true, fire: true },
  magic_missile: { id: "magic_missile", class: "mage", level: 1, target: "enemy", hits: 3, cost: 2, roll: "none", power: dice(1, 4, 1) },
  shield: { id: "shield", class: "mage", level: 1, target: "self", cost: 2, roll: "none", reaction: true },
  sleep: { id: "sleep", class: "mage", level: 2, target: "enemy", cost: 2, roll: "wis" },
  burning_hands: { id: "burning_hands", class: "mage", level: 2, target: "enemies", maxTargets: 2, cost: 2, roll: "dex", power: dice(3, 6), fire: true },
  scorching_ray: { id: "scorching_ray", class: "mage", level: 3, target: "enemy", hits: 3, cost: 3, roll: "attack", power: dice(2, 6), fire: true },
  vampiric_touch: { id: "vampiric_touch", class: "mage", level: 5, target: "enemy", cost: 5, roll: "attack", power: dice(3, 6), drain: 0.5 },
  fireball: { id: "fireball", class: "mage", level: 5, target: "enemies", cost: 5, roll: "dex", power: dice(8, 6), fire: true },
  blight: { id: "blight", class: "mage", level: 7, target: "enemy", cost: 6, roll: "con", power: dice(8, 8) },
  cone_of_cold: { id: "cone_of_cold", class: "mage", level: 9, target: "enemies", cost: 7, roll: "con", power: dice(8, 8) },
} satisfies Record<string, Spell>;

export type SpellKey = keyof typeof SPELLS;

export const SPELL_KEYS = Object.keys(SPELLS) as SpellKey[];

/** Shield: extra AC until the start of the hero's next turn, against the blow that triggered it too. */
export const SHIELD_AC = 5;

/** Levels at which a cantrip rolls one more die. */
export const CANTRIP_LEVELS = [5, 11, 17] as const;

/** A spell's save: d20 + the enemy's bonus against this + the hero's proficiency and ability bonuses. */
export const SPELL_DC_BASE = 8;

// --- Skills ---
// Fighter, Ranger and Rogue features of the SRD. Ours: uses come back after each battle (not each rest), the hunter marks
// without spending spell slots, and the rogue hides as a bonus action from level 1 (level 2 in the SRD).

export const SKILLS = {
  second_wind: { id: "second_wind", class: "warrior", level: 1, target: "self", cost: "bonus", uses: 2, power: dice(1, 10) },
  action_surge: { id: "action_surge", class: "warrior", level: 2, target: "self", cost: "free", uses: 1 },
  improved_critical: { id: "improved_critical", class: "warrior", level: 3, target: "self", cost: "passive" },
  extra_attack: { id: "extra_attack", class: "warrior", level: 5, target: "self", cost: "passive" },
  hunters_mark: { id: "hunters_mark", class: "hunter", level: 1, target: "enemy", cost: "bonus", power: dice(1, 6) },
  colossus_slayer: { id: "colossus_slayer", class: "hunter", level: 3, target: "self", cost: "passive", power: dice(1, 8) },
  extra_shot: { id: "extra_shot", class: "hunter", level: 5, target: "self", cost: "passive" },
  multiattack_defense: { id: "multiattack_defense", class: "hunter", level: 7, target: "self", cost: "passive" },
  sneak_attack: { id: "sneak_attack", class: "rogue", level: 1, target: "self", cost: "passive", power: dice(1, 6) },
  hide: { id: "hide", class: "rogue", level: 1, target: "self", cost: "bonus" },
  steady_aim: { id: "steady_aim", class: "rogue", level: 3, target: "self", cost: "bonus" },
  uncanny_dodge: { id: "uncanny_dodge", class: "rogue", level: 5, target: "self", cost: "reaction" },
  reliable_talent: { id: "reliable_talent", class: "rogue", level: 7, target: "self", cost: "passive" },
} satisfies Record<string, Skill>;

export type SkillKey = keyof typeof SKILLS;

export const SKILL_KEYS = Object.keys(SKILLS) as SkillKey[];

/** Extra Attack, which two classes have under different ids: attacks in one attack action. */
export const EXTRA_ATTACKS = 2;

/** Improved Critical: lowest d20 that is a critical hit. */
export const IMPROVED_CRIT = 19;

/** Sneak Attack: one more die every this many levels. */
export const SNEAK_LEVELS_PER_DIE = 2;

/** Uncanny Dodge: share of the damage the hero takes. */
export const DODGE_DAMAGE = 0.5;

/** Reliable Talent: a lower d20 counts as this in the checks the rogue is best at. */
export const RELIABLE_ROLL = 10;

// --- Items ---

export const ITEMS = {
  potion: { id: "potion", type: "potion", effect: { hp: dice(2, 4, 2) } },
  greater_potion: { id: "greater_potion", type: "potion", effect: { hp: dice(4, 4, 4) } },
} satisfies Record<string, Item>;

export type ItemKey = keyof typeof ITEMS;

// --- Enemies ---
// Fixed stats, no level: a goblin is always a goblin. HP, AC, attacks, saves and XP from the SRD; gold is ours. Not included:
// special rules like the wolf's Pack Tactics or the ghoul's paralysis. Damage of two types is added in one roll.

export const ENEMIES = {
  // Ours: the closest SRD monster, the Gray Ooze, is too much for a level 1 hero alone.
  slime: { hp: 9, ac: 8, initiative: -2, attack: { bonus: 3, damage: dice(1, 6, 1), count: 1 }, saves: { dex: -2, con: 1, wis: -2 }, xpReward: 25, goldReward: 2 },
  goblin_minion: { hp: 7, ac: 12, initiative: 2, attack: { bonus: 4, damage: dice(1, 4, 2), count: 1 }, saves: { dex: 2, con: 0, wis: -1 }, xpReward: 25, goldReward: 3 },
  kobold: { hp: 7, ac: 14, initiative: 2, attack: { bonus: 4, damage: dice(1, 4, 2), count: 1 }, saves: { dex: 2, con: -1, wis: -2 }, xpReward: 25, goldReward: 3 },
  goblin: { hp: 10, ac: 15, initiative: 2, attack: { bonus: 4, damage: dice(1, 6, 2), count: 1 }, saves: { dex: 2, con: 0, wis: -1 }, xpReward: 50, goldReward: 6 },
  wolf: { hp: 11, ac: 12, initiative: 2, attack: { bonus: 4, damage: dice(1, 6, 2), count: 1 }, saves: { dex: 2, con: 1, wis: 1 }, xpReward: 50, goldReward: 4 },
  skeleton: { hp: 13, ac: 14, initiative: 3, attack: { bonus: 5, damage: dice(1, 6, 3), count: 1 }, saves: { dex: 3, con: 2, wis: -1 }, sleepless: true, xpReward: 50, goldReward: 8 },
  // Ours: the SRD 5.2.1 has no orc.
  orc: { hp: 15, ac: 13, initiative: 1, attack: { bonus: 5, damage: dice(1, 12, 3), count: 1 }, saves: { dex: 1, con: 3, wis: 0 }, xpReward: 100, goldReward: 12 },
  ghoul: { hp: 22, ac: 12, initiative: 2, attack: { bonus: 4, damage: dice(2, 6, 2), count: 2 }, saves: { dex: 2, con: 0, wis: 0 }, sleepless: true, xpReward: 200, goldReward: 15 },
  ogre: { hp: 68, ac: 11, initiative: -1, attack: { bonus: 6, damage: dice(2, 8, 4), count: 1 }, saves: { dex: -1, con: 3, wis: -2 }, xpReward: 450, goldReward: 30 },
  troll: { hp: 94, ac: 15, initiative: 1, attack: { bonus: 7, damage: dice(2, 6, 4), count: 3 }, saves: { dex: 1, con: 5, wis: -1 }, regenerates: 15, xpReward: 1800, goldReward: 100 },
  wight: { hp: 82, ac: 14, initiative: 2, attack: { bonus: 4, damage: dice(2, 8, 2), count: 2 }, saves: { dex: 2, con: 3, wis: 1 }, sleepless: true, boss: true, xpReward: 700, goldReward: 200 },
} satisfies Record<string, EnemyStats>;

export type EnemyKey = keyof typeof ENEMIES;

export const ENEMY_KEYS = Object.keys(ENEMIES) as EnemyKey[];

// --- Boss ---

/** Raise Dead: once, at this share of its HP or less, the boss spends its turn calling these. */
export const BOSS_SUMMON_BELOW = 0.5;
export const BOSS_SUMMONS: readonly EnemyKey[] = ["skeleton", "skeleton", "skeleton", "skeleton"];

/** Titles on the character sheet, each for defeating one enemy. */
export const TITLES = { wight_slayer: "wight" } satisfies Record<string, EnemyKey>;

export type TitleKey = keyof typeof TITLES;

// --- Shop ---
// The shop only offers weapons that cost more than the best one the player owns (starter weapons may have no price),
// or the same for a weapon of their own class.

export const SHOP_ITEMS: Partial<Record<ItemKey, number>> = { potion: 15, greater_potion: 40 };

/** `class`: only sold to that class. */
export const SHOP_WEAPONS: Partial<Record<WeaponKey, { price: number; class?: ClassKey }>> = {
  sword: { price: 40 },
  axe: { price: 80 },
  war_hammer: { price: 150 },
  longbow: { price: 80, class: "hunter" },
  crossbow: { price: 150, class: "hunter" },
  twin_daggers: { price: 80, class: "rogue" },
  shadow_blade: { price: 150, class: "rogue" },
  ember_staff: { price: 80, class: "mage" },
  void_staff: { price: 150, class: "mage" },
};

/** The shop buys weapons back for this share of their price (rounded down), the D&D rule. */
export const SELL_SHARE = 0.5;

/** What starter weapons the shop never offers are worth when selling them: the same as the sword. */
export const STARTER_WEAPON_VALUES: Partial<Record<WeaponKey, number>> = { bow: 40, dagger: 40, staff: 40 };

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

/**
 * Attack: d20 + bonus hits at the target's AC or more. 1 always misses; 20 always hits and is critical (damage dice rolled
 * twice). Some weapons and skills crit earlier.
 */
export const FUMBLE_ROLL = 1;
export const CRIT_ROLL = 20;

/** Flee: d20 at this or more escapes (50%, same as the Python game). */
export const FLEE_TARGET = 11;

// --- Skill checks (roadmap step 5.6) ---

/** d20 + bonus at `target` or more succeeds. `expert`: the class that is best at it. */
export const CHECKS = {
  sneak: { expert: "rogue", target: 13 }, // walk past enemies that haven't seen the hero
  spot: { expert: "hunter", target: 13 }, // notice an ambush in time
  force: { expert: "warrior", target: 13 }, // open a locked chest
  decipher: { expert: "mage", target: 13 }, // read an old inscription
} satisfies Record<string, { expert: ClassKey; target: number }>;

export type CheckKey = keyof typeof CHECKS;

export const CHECK_EXPERT_BONUS = 6;
export const CHECK_BONUS = 1;

/** Everyone gets +1 each time they gain this many levels. */
export const CHECK_LEVELS_PER_BONUS = 3;

/** Forced chest: d20 at this or more holds a potion, otherwise gold. */
export const CHEST_POTION_ROLL = 11;
export const CHEST_GOLD_DICE = dice(5, 6, 10); // 15–40

/** Each failed try to force a chest costs this die, once every two levels (see halfLevel). */
export const CHEST_HURT_SIDES = 4;

/** Inscription, casters: this die once every two levels. */
export const INSCRIPTION_MANA_SIDES = 8;

/** Inscription, everyone else: this share of the XP to the next level. */
export const INSCRIPTION_XP_SHARE = 1 / 3;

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

/**
 * A calm rest heals like spending half of the hero's hit dice (hit die + CON_BONUS, once every two levels), and casters
 * recover this die of MP as many times.
 */
export const REST_MANA_SIDES = 8;
