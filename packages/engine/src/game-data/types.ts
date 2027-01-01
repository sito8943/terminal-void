// What a game is: plain data the engine receives. The rules live in the engine; the content lives in the game's package.

import type { AdvantageRule } from "../battle/types";
import type { Condition, StatData, ClassStats, ConditionStats, DamageTypeData, Dice, EnemyStats, EnemyType, GenderData, Item, RaceStats, SaveKey, Skill, Spell } from "../types";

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
  /** Ids of `scenarios` of its area where it shows up. With `rooms`, it shows up in either; without both, in all of its area. */
  scenarios?: readonly string[];
  /** Ids of `rooms` of its area where it shows up. */
  rooms?: readonly string[];
}

export interface AreaData {
  /** Recommended levels for a hero alone, first and last. */
  levels: readonly [number, number];
  groups: readonly GroupData[];
}

export interface ScenarioData {
  area: string;
}

/** Which way an exit goes, seen from its room: fixed per room, the hero has no facing. */
export type Direction = "forward" | "back" | "left" | "right" | "up" | "down";

/** A room belongs to one scenario; `exits` are the rooms the hero can walk to from here. */
export interface RoomData {
  scenario: string;
  exits: readonly string[];
  /** By exit (a room of `exits`), the way it goes; one exit per direction. An exit without one is walked to by its name. */
  directions?: Readonly<Record<string, Direction>>;
  /** Something to try in this room (an id of `features`). */
  feature?: string;
  /** Waits here, instead of the explore roll, until the hero defeats it. */
  boss?: string;
  /** false: the hero can't make camp here. Missing: they can. */
  canCamp?: boolean;
  /** true: nothing happens here: no explore roll, no fights, no treasure. A boss still waits. */
  quiet?: boolean;
  /** The hero may spar here: fight another hero, made up for each fight, or one of the enemies it names. */
  spar?: RoomSpar;
}

/** How sparring goes in a room; what is left out is `SPAR_DEFAULTS`. */
export interface RoomSpar {
  /** Ids of `enemies` to spar against, one picked with the battle's rng, in place of a made-up hero (default: a made-up hero). */
  enemies?: readonly string[];
  /** A made-up hero's level relative to the hero's, from and to, both included (default: [0, 0], the same level). */
  levels?: readonly [number, number];
  /** At 0 HP: `keep` ends the fight, the hero stays here with 1 HP and keeps everything (default); `respawn` is a normal defeat. */
  onLoss?: "keep" | "respawn";
  /** Share of the XP the hero needs for their next level that a win gives, from 0 to 1 (default: 0.1). */
  xpShare?: number;
}

/**
 * A d20 check: succeeds at `target` or more. Who is good at it is said by classes and races (`checks` on them). `expert`: the old
 * way, the one class that is best at it; the loader moves it to that class's `checks`. `stat`: the id of `stats` whose modifier goes
 * on it. `opposedBy`: the check of the enemies that it goes against (sneak: their spot); then the target is 10 + their best bonus.
 */
export interface CheckData {
  /** The old way: put `checks: { <id>: "expert" }` on the class instead. */
  expert?: string;
  target: number;
  stat?: string;
  opposedBy?: string;
}

/** One building block of what a room feature gives (games/README.md shows each one). */
export type FeatureReward = (
  /** A d20: `itemFrom` or more holds the item, anything lower holds gold. */
  | { do: "loot"; item: string; itemFrom: number; gold: Dice }
  /** MP: this die once every two levels of the hero. */
  | { do: "mana"; sides: number }
  /** This share of the XP to the next level. */
  | { do: "xp"; share: number }
) & {
  /** Who gets it (default: everyone). `casters`: classes with spells. */
  only?: "casters" | "others";
  /** Only heroes of these classes get it (default: any); with `only`, both must hold. */
  classes?: readonly string[];
};

/** Someone who stands in a room: talks, and may give something once. */
export interface NpcData {
  room: string;
  /** What it is, for its name from the dictionary and for its words. */
  race?: string;
  gender?: string;
  class?: string;
  /** Item ids it sells, at the game's usual prices (`shopItems`). If any NPC has a shop, the shop is only where one stands. */
  shop?: readonly string[];
  /** What it gives the first time the hero talks to it, like a feature's rewards. */
  gives?: readonly FeatureReward[];
  /** Ids of the quests it gives, in order of preference. A quest has one giver at most. */
  quests?: readonly string[];
}

/** One thing to do in a quest: defeat an enemy (`count` times, default 1), go to a room or talk to an NPC. */
export type QuestObjective = { defeat: string; count?: number } | { go: string } | { talk: string };

/** Something an NPC asks for. */
export interface QuestData {
  objectives: readonly QuestObjective[];
  /** Only the first objective not met yet can progress (default: any order). */
  inOrder?: boolean;
  /** Completed by talking to its giver (default: when the last objective is met). */
  deliver?: boolean;
  /** `false`: it can't be turned down, so it starts as soon as its giver tells it (default: it is offered). */
  declinable?: boolean;
  /** Quests to complete before this one is offered. */
  after?: readonly string[];
  /** Only heroes of these classes are offered it (default: any). */
  classes?: readonly string[];
  /** Only heroes of these races are offered it; a subrace counts as its race too (default: any). */
  races?: readonly string[];
  /** The hero's level from which it is offered (default: 1). */
  minLevel?: number;
  /** Given on completion, like what an NPC gives. */
  rewards?: readonly FeatureReward[];
}

/** Something to try in a room: a check, what a failure costs and what success gives. */
export interface FeatureData {
  check: string;
  /** Other checks that try it too, each its own option: the hero picks one (force a chest or pick its lock). */
  orChecks?: readonly string[];
  /** Can be tried again after failing (default: one try only). */
  retry?: boolean;
  /** A failure costs HP: this die once every two levels, and only a hero who can survive it may try. */
  hurt?: { sides: number };
  rewards: readonly FeatureReward[];
}

/** What a stat does besides being a save: armor (AC), HP (each level) and initiative. */
export type StatRole = "armor" | "hp" | "initiative";

/** Every tunable number and table of the rules. */
export interface GameRules {
  /** In a game without `statFor.hp`: the Constitution bonus of every hero, added to each level's HP and to resting. */
  conBonus?: number;
  /** By role, the id of `stats` whose modifier does it (D&D: DEX for armor and initiative, CON for HP). */
  statFor?: Readonly<Partial<Record<StatRole, string>>>;
  /** In a game without `stats`: [from this level, bonus], added to attacks, damage and spells in place of the main stat's modifier. */
  abilityBonus?: readonly (readonly [number, number])[];
  /** Levels at which the class's main stat goes up by 2, up to 20 (D&D's ability score improvements). */
  statIncreases?: readonly number[];
  /** [from this level, bonus]: added to attacks and spells. */
  proficiency: readonly (readonly [number, number])[];
  maxLevel: number;
  /** Total XP to be each level (index 0 = level 1). */
  xpTable: readonly number[];
  /** Share of `xpTable` a hero really needs. */
  xpShare: number;
  /** Max MP of classes with spells at each level (index 0 = level 1). */
  mpTable: readonly number[];
  /** Levels at which a cantrip rolls one more die. */
  cantripLevels: readonly number[];
  /** A spell's save: d20 + the enemy's bonus against this + the hero's proficiency and stat bonuses. */
  spellDcBase: number;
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
  /** For checks without a `stat`: what an expert adds, a proficient one (`checkBonus` if missing), and every other one. */
  checkExpertBonus?: number;
  checkProficientBonus?: number;
  checkBonus?: number;
  /** For checks without a `stat`: everyone gets +1 to checks each time they gain this many levels. */
  checkLevelsPerBonus?: number;
  /** The save that keeps a spell with `concentration` up when the hero is hurt, against 10 or half of the damage (D&D: CON). Without it, being hurt never ends one. */
  concentration?: { save: SaveKey };
  /** The condition the surprised side starts a battle with. Without it, surprise is only disadvantage on initiative. */
  surprised?: Condition;
  /** What advantage and disadvantage do to a d20 (DEFAULT_ADVANTAGE if missing). */
  advantage?: AdvantageRule;
  /** Share of the gold lost when defeated (rounded down). */
  defeatGoldLoss: number;
  /** Watch roll: ambushed at or below this + turns already rested. */
  restAmbushBase: number;
  restAmbushCap: number;
  /** A watch roll of this is a perfect sleep: full HP. */
  restPerfectRoll: number;
  /** A calm rest recovers this die of MP, once every two levels. */
  restManaSides: number;
  /** Damage against what is weak to it, and against what resists it (DEFAULT_DAMAGE if missing). */
  damage?: { weak: number; resists: number };
}

/** The content tables by name, each keyed by id. What each row is. */
export interface Tables {
  classes: ClassStats;
  /** By class: the weapon new heroes hold. */
  starterWeapons: string;
  spells: Spell;
  skills: Skill;
  /** Potions and weapons. */
  items: Item;
  enemies: EnemyStats;
  /** Titles on the character sheet, each for defeating one enemy. */
  titles: string;
  /** By item: its price. */
  shopItems: number;
  /** By weapon: what it is worth to the shop, for the ones it never offers. */
  sellValues: number;
  areas: AreaData;
  scenarios: ScenarioData;
  rooms: RoomData;
  /** What there is to try in rooms. */
  features: FeatureData;
  checks: CheckData;
}

export type TableName = keyof Tables;

export type ContentTables = { readonly [K in TableName]: Readonly<Record<string, Tables[K]>> };

/** A whole game. The order of each table is the order the engine lists its rows in. */
export interface GameData extends ContentTables {
  /** A game may name any check, but has to define the ones the rules ask for. */
  readonly checks: Readonly<Record<string, CheckData>>;
  /** The stats heroes and enemies have scores in (Strength, Dexterity…), in the order they are shown. */
  readonly stats?: Readonly<Record<string, StatData>>;
  /** Kinds of damage (fire, slashing…). Without them, nothing is weak to anything. */
  readonly damageTypes?: Readonly<Record<string, DamageTypeData>>;
  /** Kinds of enemies (undead, beast…). */
  readonly enemyTypes?: Readonly<Record<string, EnemyType>>;
  /** Races to choose from. Without them, the player is never asked. */
  readonly races?: Readonly<Record<string, RaceStats>>;
  /** What each condition does (Poisoned, Prone…). Without it, the game has BUILT_IN_CONDITIONS. */
  readonly conditions?: Readonly<Record<string, ConditionStats>>;
  /** The race of heroes that have none: the ones saved before the game had races. Needed with `races`. */
  readonly defaultRace?: string;
  /** Genders to choose from. Without them, the player is never asked. */
  readonly genders?: Readonly<Record<string, GenderData>>;
  /** Names for made-up characters: race id (or `any`) → gender id (or `any`) → names. Names are not translated. */
  readonly names?: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  /** People who stand in rooms, by id, in the order the game lists them. */
  readonly npcs?: Readonly<Record<string, NpcData>>;
  /** What the NPCs ask for, by id. */
  readonly quests?: Readonly<Record<string, QuestData>>;
  /** The gender of heroes that have none: the ones saved before the game had genders. Needed with `genders`. */
  readonly defaultGender?: string;
  /** Where new heroes start, and where defeated heroes wake up until they make camp somewhere. */
  readonly startRoom: string;
  /** The potion every new hero carries, `starterPotions` of it (none if missing; classes and races can have their own `startingItems`). */
  readonly potionItem?: string;
  readonly starterPotions?: number;
  readonly rules: GameRules;
  /** Old enemy id → the one that replaced it, so saves keep their defeated enemies. */
  readonly renamedEnemies?: Readonly<Record<string, string>>;
  /** Old room id → the one it has now, so saved heroes stay where they were. */
  readonly renamedRooms?: Readonly<Record<string, string>>;
}

/** Any function that takes the game first. */
export type GameFunction = (game: GameData, ...args: never[]) => unknown;

/** Those functions without their first parameter. */
export type Bound<F> = {
  [K in keyof F]: F[K] extends (game: GameData, ...args: infer A) => infer R ? (...args: A) => R : never;
};
