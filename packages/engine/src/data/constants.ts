// Game data (port of prefabs/*.py). Balance values started 1:1 with the Python midterm;
// changes are noted next to each value.

import type { ClassStats, Item, Skill, Spell, Weapon } from "../types";
import type { EnemyTemplate, EventKind } from "./types";
import { dice, flat } from "../dice/dice";
import { baseStats, enemyStats } from "./utils";

// --- Weapons ---

export const WEAPONS = {
  // Averages ≈ the Python flat damage (+0.5), so balance stays close.
  unarmed: { id: "unarmed", damage: flat(1) },
  rusty_knife: { id: "rusty_knife", damage: dice(1, 4, 1) }, // goblins: a dagger without the bonus DEF
  claws: { id: "claws", damage: dice(1, 8, 2) },
  grave_touch: { id: "grave_touch", damage: dice(2, 6, 3) },
  greatclub: { id: "greatclub", damage: dice(2, 6, 2) },
  sword: { id: "sword", damage: dice(1, 8, 1) }, // 2–9 (was 5)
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
  // Mage: stronger spells.
  staff: { id: "staff", damage: dice(1, 4, 1) }, // 2–5 (was 3)
  ember_staff: { id: "ember_staff", damage: dice(1, 6, 2), spellPower: 3 },
  void_staff: { id: "void_staff", damage: dice(1, 8, 3), spellPower: 6 },
  // Legendary: the Lich's reward, one per class. Names from the D&D SRD 5.2.1 (see Skills), our numbers.
  vorpal_sword: { id: "vorpal_sword", damage: dice(2, 10, 4), crit: 18, legendary: true },
  oathbow: { id: "oathbow", damage: dice(2, 12, 8), crit: 15, legendary: true },
  venom_dagger: { id: "venom_dagger", damage: dice(3, 6, 4), defense: 7, legendary: true },
  magi_staff: { id: "magi_staff", damage: dice(2, 8, 4), spellPower: 10, legendary: true },
} satisfies Record<string, Weapon>;

export type WeaponKey = keyof typeof WEAPONS;

// --- Classes ---
// Only casters (classes with SPELLS) use MP; the UI hides it for the rest.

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
  mage: baseStats({
    id: "mage", hp: 70, mp: 40, atk: 6, defense: 0,
    hpMultiplier: 1, mpMultiplier: 0.6, atkMultiplier: 0.5, defenseMultiplier: 0,
  }),
} satisfies Record<string, ClassStats>;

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
// Several come from the D&D SRD 5.2.1 (see Skills); the numbers are ours.

export const SPELLS = {
  firebolt: { id: "firebolt", class: "mage", level: 1, target: "enemy", cost: 6, power: dice(2, 8, 10), powerPerLevel: 3, fire: true },
  magic_missile: { id: "magic_missile", class: "mage", level: 1, target: "random", hits: 3, cost: 4, power: dice(1, 4, 2), powerPerLevel: 2 },
  shield: { id: "shield", class: "mage", level: 1, target: "self", cost: 6, free: true },
  mend: { id: "mend", class: "mage", level: 2, target: "self", cost: 8, power: dice(3, 8, 12), powerPerLevel: 3 },
  sleep: { id: "sleep", class: "mage", level: 3, target: "enemy", cost: 8 },
  burning_hands: { id: "burning_hands", class: "mage", level: 4, target: "enemies", maxTargets: 2, cost: 9, power: dice(2, 8, 6), powerPerLevel: 1, fire: true },
  chain_lightning: { id: "chain_lightning", class: "mage", level: 5, target: "enemies", cost: 14, power: dice(2, 6, 4), powerPerLevel: 1 },
  vampiric_touch: { id: "vampiric_touch", class: "mage", level: 6, target: "enemy", cost: 8, power: dice(2, 8, 6), powerPerLevel: 3, drain: 0.5 },
  fireball: { id: "fireball", class: "mage", level: 7, target: "enemies", cost: 14, power: dice(3, 6, 4), powerPerLevel: 2, fire: true },
  disintegrate: { id: "disintegrate", class: "mage", level: 8, target: "enemy", cost: 12, power: dice(4, 10, 15), powerPerLevel: 4 },
} satisfies Record<string, Spell>;

export type SpellKey = keyof typeof SPELLS;

export const SPELL_KEYS = Object.keys(SPELLS) as SpellKey[];

/** Shield: extra DEF until the end of the round. */
export const SHIELD_DEFENSE = 5;

/** Sleep: lands with a d20 at this or more, and lasts this many enemy turns. */
export const SLEEP_TARGET = 6;
export const SLEEP_TURNS = 2;

// --- Skills ---
// Ideas and names from the D&D SRD 5.2.1 (CC-BY-4.0, see README); the numbers are ours.

export const SKILLS = {
  // The SRD rule (1d10 + level) three times over, because our heroes have about three times the HP: ~17% of it.
  second_wind: { id: "second_wind", class: "warrior", level: 1, target: "self", uses: 1, free: true, power: dice(3, 10, 3), powerPerLevel: 3 },
  action_surge: { id: "action_surge", class: "warrior", level: 1, target: "enemy", uses: 1, free: false },
  cleave: { id: "cleave", class: "warrior", level: 3, target: "enemy", uses: 2, free: false },
  reckless_attack: { id: "reckless_attack", class: "warrior", level: 5, target: "enemy", uses: 2, free: false },
  indomitable: { id: "indomitable", class: "warrior", level: 8, target: "self", uses: 1, free: true, passive: true },
  hunters_mark: { id: "hunters_mark", class: "hunter", level: 1, target: "enemy", uses: 1, free: true, power: dice(1, 6), powerPerLevel: 1 },
  volley: { id: "volley", class: "hunter", level: 1, target: "enemies", uses: 1, free: false },
  colossus_slayer: { id: "colossus_slayer", class: "hunter", level: 3, target: "enemy", uses: 2, free: false, power: dice(1, 8), powerPerLevel: 1 },
  horde_breaker: { id: "horde_breaker", class: "hunter", level: 5, target: "enemy", uses: 1, free: false },
  multiattack: { id: "multiattack", class: "hunter", level: 8, target: "enemy", uses: 1, free: false },
  sneak_attack: { id: "sneak_attack", class: "rogue", level: 1, target: "enemy", uses: 2, free: false, power: dice(3, 6), powerPerLevel: 2 },
  hide: { id: "hide", class: "rogue", level: 1, target: "self", uses: 1, free: false },
  cunning_strike: { id: "cunning_strike", class: "rogue", level: 3, target: "enemy", uses: 2, free: false },
  uncanny_dodge: { id: "uncanny_dodge", class: "rogue", level: 5, target: "self", uses: 1, free: true },
  evasion: { id: "evasion", class: "rogue", level: 8, target: "self", uses: 1, free: true },
} satisfies Record<string, Skill>;

export type SkillKey = keyof typeof SKILLS;

export const SKILL_KEYS = Object.keys(SKILLS) as SkillKey[];

/** Extra DEF while hidden. */
export const HIDE_DEFENSE = 12;

/** Share of the normal damage each Volley arrow deals. */
export const VOLLEY_DAMAGE = 0.8;

/** Share of the normal damage of the second Action Surge strike. */
export const SURGE_DAMAGE = 0.5;

/** Share of the normal damage Cleave deals to the second enemy. */
export const CLEAVE_DAMAGE = 0.5;

/** Reckless Attack: crits from this d20, but costs DEF until the hero's next move. */
export const RECKLESS_CRIT = 15;
export const RECKLESS_DEFENSE = -5;

/** Cunning Strike: if it lands, a d20 at this or more makes the enemy lose its next turn. */
export const STUN_TARGET = 11;

/** Uncanny Dodge: share of the damage the hero takes until the end of the round. */
export const GUARD_DAMAGE = 0.5;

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
  // From the D&D SRD 5.2.1 (see Skills): weak alone, so it only comes in groups.
  kobold: {
    weapon: "rusty_knife", xpReward: 6, goldReward: 3,
    stats: enemyStats({ id: "kobold", hp: 35, mp: 0, atk: 8, defense: 1 }),
  },
  wolf: {
    weapon: "unarmed", xpReward: 12, goldReward: 3,
    stats: enemyStats({ id: "wolf", hp: 70, mp: 0, atk: 14, defense: 2 }),
  },
  orc: {
    weapon: "axe", xpReward: 25, goldReward: 15,
    stats: enemyStats({ id: "orc", hp: 90, mp: 0, atk: 12, defense: 3, hpMultiplier: 1.5 }),
  },
  // Kernel Abyss: monsters from the D&D SRD 5.2.1 (see Skills) with our numbers. They grow faster than
  // the rest (+2 ATK per level), so the area stays dangerous at high level.
  skeleton: {
    weapon: "sword", xpReward: 20, goldReward: 10,
    stats: enemyStats({ id: "skeleton", hp: 80, mp: 0, atk: 14, defense: 3, hpMultiplier: 1.2, atkMultiplier: 1 }),
  },
  ghoul: {
    weapon: "claws", xpReward: 25, goldReward: 12,
    stats: enemyStats({ id: "ghoul", hp: 90, mp: 0, atk: 14, defense: 2, hpMultiplier: 1.2, atkMultiplier: 1 }),
  },
  ogre: {
    weapon: "greatclub", xpReward: 40, goldReward: 25,
    stats: enemyStats({ id: "ogre", hp: 110, mp: 0, atk: 15, defense: 0, hpMultiplier: 1.3, atkMultiplier: 1 }),
  },
  troll: {
    weapon: "claws", xpReward: 50, goldReward: 35, regenerates: 0.03,
    stats: enemyStats({ id: "troll", hp: 105, mp: 0, atk: 14, defense: 1, hpMultiplier: 1.2, atkMultiplier: 1 }),
  },
  // Boss of the Kernel Abyss, also from the SRD. See Boss below.
  lich: {
    weapon: "grave_touch", xpReward: 200, goldReward: 200, boss: true,
    stats: enemyStats({ id: "lich", hp: 200, mp: 0, atk: 12, defense: 2 }),
  },
} satisfies Record<string, EnemyTemplate>;

export type EnemyKey = keyof typeof ENEMIES;

export const ENEMY_KEYS = Object.keys(ENEMIES) as EnemyKey[];

/**
 * Level of the enemies in a group: this share of the hero's (rounded down, at least 1), minus the area's
 * `groupsBelow`. They keep all their HP, as in D&D: a group is made of weaker monsters. Alone, an enemy has the hero's level.
 */
export const GROUP_LEVEL_SHARE = 0.5;

// --- Boss ---

/** A boss is never below this level, whatever the hero's. */
export const BOSS_MIN_LEVEL = 8;

/** Power Word: every this many turns it only gathers power, and its next attack deals this many times the damage. */
export const BOSS_CHARGE_TURNS = 3;
export const BOSS_CHARGE_DAMAGE = 2;

/** Raise Dead: once, at this share of its HP or less, it spends a turn calling these: level 1, each with this share of their HP. */
export const BOSS_SUMMON_BELOW = 0.5;
export const BOSS_SUMMONS: readonly EnemyKey[] = ["skeleton", "skeleton"];
export const BOSS_SUMMON_LEVEL = 1;
export const BOSS_SUMMON_HP = 0.45;

/** Titles on the character sheet, each for defeating one enemy. */
export const TITLES = { lich_slayer: "lich" } satisfies Record<string, EnemyKey>;

export type TitleKey = keyof typeof TITLES;

// --- Shop ---
// The shop only offers weapons that cost more than the best one the player owns (starter weapons may have no price),
// or the same for a weapon of their own class.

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

/** Attack d20: 1 always misses, 20 is a critical hit (weapon dice ×2, can't be dodged). Weapons may crit earlier. */
export const FUMBLE_ROLL = 1;
export const CRIT_ROLL = 20;
export const CRIT_MULTIPLIER = 2;

/** Dodge: target rolls d20 + DEF; dodges at this total or more (DEF 0 → 5%, DEF 2 → 15%, DEF 3 → 20%). */
export const DODGE_TARGET = 20;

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

/** Each failed try to force a chest costs (level + CHEST_HURT_EXTRA_DICE) d CHEST_HURT_SIDES HP. */
export const CHEST_HURT_EXTRA_DICE = 1;
export const CHEST_HURT_SIDES = 4;

/** Inscription, casters: (level + INSCRIPTION_MANA_EXTRA_DICE) d INSCRIPTION_MANA_SIDES MP. */
export const INSCRIPTION_MANA_EXTRA_DICE = 3;
export const INSCRIPTION_MANA_SIDES = 6;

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

/** Healing after a calm rest: (level + REST_HEAL_EXTRA_DICE) d REST_HEAL_SIDES. Level 1 → 4d8 (4–32). */
export const REST_HEAL_EXTRA_DICE = 3;
export const REST_HEAL_SIDES = 8;

/** MP casters recover after a calm rest: (level + REST_MANA_EXTRA_DICE) d REST_MANA_SIDES. Level 1 → 4d6 (4–24). */
export const REST_MANA_EXTRA_DICE = 3;
export const REST_MANA_SIDES = 6;
