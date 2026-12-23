// What a game is: plain data the engine receives. The rules live in the engine; the content lives in the game's package.

import type { CheckKey } from "../checks/types";
import type { ClassStats, Dice, EnemyStats, Item, Skill, Spell, Weapon } from "../types";

export type EventKind = "surprise" | "battle" | "nothing" | "treasure";

/** Who comes, alone or together. */
export interface GroupData {
  enemies: readonly string[];
  /** The hero's level from which they show up (always, if missing). */
  minLevel?: number;
  /** The hero's last level at which they show up (always, if missing). */
  maxLevel?: number;
  /** How often, compared with the rest (default: 1). */
  weight?: number;
}

export interface AreaData {
  /** Recommended levels for a hero alone, first and last. */
  levels: readonly [number, number];
  groups: readonly GroupData[];
}

export interface ScenarioData {
  area: string;
}

/** Something to try once in a room: force a locked chest or decipher an old inscription. */
export type RoomFeature = "chest" | "inscription";

/** A room belongs to one scenario; `exits` are the rooms the hero can walk to from here. */
export interface RoomData {
  scenario: string;
  exits: readonly string[];
  feature?: RoomFeature;
  /** Waits here, instead of the explore roll, until the hero defeats it. */
  boss?: string;
}

/** A d20 check: succeeds at `target` or more. `expert`: the class that is best at it. */
export interface CheckData {
  expert: string;
  target: number;
}

/** A weapon on sale, and the class that is trained with it. */
export interface ShopWeaponData {
  price: number;
  class: string;
}

/** Every tunable number and table of the rules. */
export interface GameRules {
  /** Constitution bonus of every hero, added to each level's HP. */
  conBonus: number;
  /** [from this level, bonus]: the class's main ability, added to attacks and damage. */
  abilityBonus: readonly (readonly [number, number])[];
  /** [from this level, bonus]: added to attacks and spells. */
  proficiency: readonly (readonly [number, number])[];
  maxLevel: number;
  /** Total XP to be each level (index 0 = level 1). */
  xpTable: readonly number[];
  /** Share of `xpTable` a hero really needs. */
  xpShare: number;
  /** Max MP of casters at each level (index 0 = level 1). */
  mpTable: readonly number[];
  /** Shield: extra AC until the start of the hero's next turn, against the blow that triggered it too. */
  shieldAc: number;
  /** Levels at which a cantrip rolls one more die. */
  cantripLevels: readonly number[];
  /** A spell's save: d20 + the enemy's bonus against this + the hero's proficiency and ability bonuses. */
  spellDcBase: number;
  /** Extra Attack: attacks in one attack action. */
  extraAttacks: number;
  /** Improved Critical: lowest d20 that is a critical hit. */
  improvedCrit: number;
  /** Sneak Attack: one more die every this many levels. */
  sneakLevelsPerDie: number;
  /** Uncanny Dodge: share of the damage the hero takes. */
  dodgeDamage: number;
  /** Reliable Talent: a lower d20 counts as this in the checks the hero is best at. */
  reliableRoll: number;
  /** A boss raises the dead once, at this share of its HP or less. */
  bossSummonBelow: number;
  /** The shop buys weapons back for this share of their price (rounded down). */
  sellShare: number;
  /** Explore: one d20, each event covers rolls up to its max (inclusive). */
  exploreTable: ReadonlyArray<readonly [EventKind, number]>;
  treasureDice: Dice;
  /** An attack d20 of this or less always misses. */
  fumbleRoll: number;
  /** Lowest attack d20 that is a critical hit, without a weapon or a skill that says otherwise. */
  critRoll: number;
  /** Flee: d20 at this or more escapes. */
  fleeTarget: number;
  checkExpertBonus: number;
  checkBonus: number;
  /** Everyone gets +1 to checks each time they gain this many levels. */
  checkLevelsPerBonus: number;
  /** Forced chest: d20 at this or more holds a potion, otherwise gold. */
  chestPotionRoll: number;
  chestGoldDice: Dice;
  /** Each failed try to force a chest costs this die, once every two levels (see halfLevel). */
  chestHurtSides: number;
  /** Inscription, casters: this die once every two levels. */
  inscriptionManaSides: number;
  /** Inscription, everyone else: this share of the XP to the next level. */
  inscriptionXpShare: number;
  /** Share of the gold lost when defeated (rounded down). */
  defeatGoldLoss: number;
  /** Watch roll: ambushed at or below this + turns already rested. */
  restAmbushBase: number;
  restAmbushCap: number;
  /** A watch roll of this is a perfect sleep: full HP. */
  restPerfectRoll: number;
  /** A calm rest recovers this die of MP, once every two levels. */
  restManaSides: number;
}

/** The content tables by name, each keyed by id. What each row is. */
export interface Tables {
  weapons: Weapon;
  classes: ClassStats;
  /** By class: the weapon new heroes hold. */
  starterWeapons: string;
  /** By class: what it wins from a boss. A class may have none. */
  legendaryWeapons: string;
  spells: Spell;
  skills: Skill;
  items: Item;
  enemies: EnemyStats;
  /** Titles on the character sheet, each for defeating one enemy. */
  titles: string;
  /** By item: its price. */
  shopItems: number;
  shopWeapons: ShopWeaponData;
  /** By weapon: what the shop pays for starter weapons it never offers. */
  starterWeaponValues: number;
  areas: AreaData;
  scenarios: ScenarioData;
  rooms: RoomData;
}

export type TableName = keyof Tables;

export type ContentTables = { readonly [K in TableName]: Readonly<Record<string, Tables[K]>> };

/** A whole game. The order of each table is the order the engine lists its rows in. */
export interface GameData extends ContentTables {
  /** The checks the rules ask for: a game has to define all of them. */
  readonly checks: Readonly<Record<CheckKey, CheckData>>;
  /** Where new heroes start, and where defeated heroes wake up until they make camp somewhere. */
  readonly startRoom: string;
  /** The item new heroes carry and chests hold. */
  readonly potionItem: string;
  readonly starterPotions: number;
  /** Enemies a boss raises. */
  readonly bossSummons: readonly string[];
  readonly rules: GameRules;
}

/** Any function that takes the game first. */
export type GameFunction = (game: GameData, ...args: never[]) => unknown;

/** Those functions without their first parameter. */
export type Bound<F> = {
  [K in keyof F]: F[K] extends (game: GameData, ...args: infer A) => infer R ? (...args: A) => R : never;
};
