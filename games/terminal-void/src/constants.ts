// Terminal Void's content. The scale is the one of the D&D SRD 5.2.1 (CC-BY-4.0, see README): HP, AC, attack bonuses, damage dice and XP.
// What the SRD doesn't have, or we changed, says so next to it. The numbers of the rules are in rules.ts.

import { dice, type CheckData, type ClassStats, type EnemyStats, type FeatureData, type Item, type RaceStats, type ShopWeaponData, type Skill, type Spell, type Weapon } from "@terminal-void/engine";

// --- Weapons ---
// `bonus` (+1, +2, +3) is added to attack and damage rolls, as in D&D magic weapons. The hero's own bonuses are apart (see the engine's stats.ts).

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

export type ClassKey = keyof typeof CLASSES;

export const CLASS_KEYS = Object.keys(CLASSES) as ClassKey[];

// --- Races ---
// Added to the class. The dwarf's is the SRD's Dwarven Toughness; the elf's and the orc's are ours.

export const RACES = {
  human: { id: "human" },
  dwarf: { id: "dwarf", hpPerLevel: 1 },
  elf: { id: "elf", initiative: 2 },
  orc: { id: "orc", attackBonus: 1 },
} satisfies Record<string, RaceStats>;

export type RaceKey = keyof typeof RACES;

/** Heroes from before there were races are human: it adds nothing, so they stay as they were. */
export const DEFAULT_RACE: RaceKey = "human";

export const STARTER_WEAPONS: Record<ClassKey, WeaponKey> = {
  warrior: "sword",
  hunter: "bow",
  rogue: "dagger",
  mage: "staff",
};

export const STARTER_POTIONS = 2;

/** What new heroes carry; chests can hold it too. */
export const POTION_ITEM = "potion" satisfies string;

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
  shield: { id: "shield", class: "mage", level: 1, target: "self", cost: 2, roll: "none", reaction: true, shield: { ac: 5 } },
  sleep: { id: "sleep", class: "mage", level: 2, target: "enemy", cost: 2, roll: "wis", status: "asleep" },
  burning_hands: { id: "burning_hands", class: "mage", level: 2, target: "enemies", maxTargets: 2, cost: 2, roll: "dex", power: dice(3, 6), fire: true },
  scorching_ray: { id: "scorching_ray", class: "mage", level: 3, target: "enemy", hits: 3, cost: 3, roll: "attack", power: dice(2, 6), fire: true },
  vampiric_touch: { id: "vampiric_touch", class: "mage", level: 5, target: "enemy", cost: 5, roll: "attack", power: dice(3, 6), drain: 0.5 },
  fireball: { id: "fireball", class: "mage", level: 5, target: "enemies", cost: 5, roll: "dex", power: dice(8, 6), fire: true },
  blight: { id: "blight", class: "mage", level: 7, target: "enemy", cost: 6, roll: "con", power: dice(8, 8) },
  cone_of_cold: { id: "cone_of_cold", class: "mage", level: 9, target: "enemies", cost: 7, roll: "con", power: dice(8, 8) },
} satisfies Record<string, Spell>;

export type SpellKey = keyof typeof SPELLS;

export const SPELL_KEYS = Object.keys(SPELLS) as SpellKey[];

// --- Skills ---
// Fighter, Ranger and Rogue features of the SRD. Ours: uses come back after each battle (not each rest), the hunter marks
// without spending spell slots, and the rogue hides as a bonus action from level 1 (level 2 in the SRD).

export const SKILLS = {
  second_wind: { id: "second_wind", class: "warrior", level: 1, target: "self", cost: "bonus", uses: 2, effects: [{ do: "heal", dice: dice(1, 10), perLevel: 1 }] },
  action_surge: { id: "action_surge", class: "warrior", level: 2, target: "self", cost: "free", uses: 1, effects: [{ do: "extraActions", count: 1 }] },
  improved_critical: { id: "improved_critical", class: "warrior", level: 3, target: "self", cost: "passive", effects: [{ do: "critFrom", roll: 19 }] },
  extra_attack: { id: "extra_attack", class: "warrior", level: 5, target: "self", cost: "passive", effects: [{ do: "attacks", count: 2 }] },
  hunters_mark: { id: "hunters_mark", class: "hunter", level: 1, target: "enemy", cost: "bonus", effects: [{ do: "markEnemy" }, { do: "extraDamage", dice: dice(1, 6), when: "marked" }] },
  colossus_slayer: { id: "colossus_slayer", class: "hunter", level: 3, target: "self", cost: "passive", effects: [{ do: "extraDamage", dice: dice(1, 8), when: "wounded", oncePerTurn: true }] },
  extra_shot: { id: "extra_shot", class: "hunter", level: 5, target: "self", cost: "passive", effects: [{ do: "attacks", count: 2 }] },
  multiattack_defense: { id: "multiattack_defense", class: "hunter", level: 7, target: "self", cost: "passive", effects: [{ do: "guardAfterHit" }] },
  sneak_attack: { id: "sneak_attack", class: "rogue", level: 1, target: "self", cost: "passive", effects: [{ do: "extraDamage", dice: dice(1, 6), when: "advantage", oncePerTurn: true, moreDieEvery: 2 }] },
  hide: { id: "hide", class: "rogue", level: 1, target: "self", cost: "bonus", effects: [{ do: "conceal", check: "sneak" }] },
  steady_aim: { id: "steady_aim", class: "rogue", level: 3, target: "self", cost: "bonus", effects: [{ do: "aim" }] },
  uncanny_dodge: { id: "uncanny_dodge", class: "rogue", level: 5, target: "self", cost: "reaction", effects: [{ do: "softenHit", takes: 0.5 }] },
  reliable_talent: { id: "reliable_talent", class: "rogue", level: 7, target: "self", cost: "passive", effects: [{ do: "minimumRoll", roll: 10 }] },
} satisfies Record<string, Skill>;

export type SkillKey = keyof typeof SKILLS;

export const SKILL_KEYS = Object.keys(SKILLS) as SkillKey[];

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
  // The boss. Raise Dead: below half its HP it calls four skeletons, once.
  wight: { hp: 82, ac: 14, initiative: 2, attack: { bonus: 4, damage: dice(2, 8, 2), count: 2 }, saves: { dex: 2, con: 3, wis: 1 }, sleepless: true, boss: true, summons: { below: 0.5, enemies: ["skeleton", "skeleton", "skeleton", "skeleton"] }, xpReward: 700, goldReward: 200 },
} satisfies Record<string, EnemyStats>;

export type EnemyKey = keyof typeof ENEMIES;

export const ENEMY_KEYS = Object.keys(ENEMIES) as EnemyKey[];

/** Enemies that another one replaced: saves where the old one was beaten count the new one. */
export const RENAMED_ENEMIES = { lich: "wight" } satisfies Record<string, EnemyKey>;

// --- Titles ---

/** Titles on the character sheet, each for defeating one enemy. */
export const TITLES = { wight_slayer: "wight" } satisfies Record<string, EnemyKey>;

export type TitleKey = keyof typeof TITLES;

// --- Shop ---
// The shop only offers the weapons each class is trained with, as in D&D, and none cheaper than the best one the player owns.

export const SHOP_ITEMS = { potion: 15, greater_potion: 40 } satisfies Partial<Record<ItemKey, number>>;

export const SHOP_WEAPONS = {
  sword: { price: 40, class: "warrior" },
  axe: { price: 80, class: "warrior" },
  war_hammer: { price: 150, class: "warrior" },
  longbow: { price: 80, class: "hunter" },
  crossbow: { price: 150, class: "hunter" },
  twin_daggers: { price: 80, class: "rogue" },
  shadow_blade: { price: 150, class: "rogue" },
  ember_staff: { price: 80, class: "mage" },
  void_staff: { price: 150, class: "mage" },
} satisfies Partial<Record<WeaponKey, ShopWeaponData & { class: ClassKey }>>;

/** What starter weapons the shop never offers are worth when selling them: the same as the sword. */
export const STARTER_WEAPON_VALUES = { bow: 40, dagger: 40, staff: 40 } satisfies Partial<Record<WeaponKey, number>>;

// --- Skill checks (roadmap step 5.6) ---

/** d20 + bonus at `target` or more succeeds. `expert`: the class that is best at it. */
export const CHECKS = {
  sneak: { expert: "rogue", target: 13 }, // walk past enemies that haven't seen the hero
  spot: { expert: "hunter", target: 13 }, // notice an ambush in time
  force: { expert: "warrior", target: 13 }, // open a locked chest
  decipher: { expert: "mage", target: 13 }, // read an old inscription
} satisfies Record<string, CheckData & { expert: ClassKey }>;

// --- What there is to try in a room (roadmap step 5.6) ---

export const FEATURES = {
  // A locked chest: 15–40 gold, or a potion on a d20 of 11+. It can be forced again, at 1d4 HP per failure every two levels.
  chest: { check: "force", retry: true, hurt: { sides: 4 }, rewards: [{ do: "loot", item: POTION_ITEM, itemFrom: 11, gold: dice(5, 6, 10) }] },
  // An old inscription, one try: MP for casters, a third of the XP to the next level for the rest.
  inscription: { check: "decipher", rewards: [{ do: "mana", sides: 8, only: "casters" }, { do: "xp", share: 1 / 3, only: "others" }] },
} satisfies Record<string, FeatureData>;

export type FeatureKey = keyof typeof FEATURES;
