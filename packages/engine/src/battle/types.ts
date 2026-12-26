import type { Character } from "../character/types";
import type { Enemy } from "../enemies/types";
import type { Message } from "../messages/types";
import type { SaveKey } from "../stats/types";

/**
 * A D&D condition in battle. `prone`: attacks with disadvantage; melee attacks against it have advantage, ranged ones disadvantage;
 * it stands up at the start of its turn. `paralyzed` (only on the hero for now): loses its turns and reactions, fails STR and DEX
 * saves; attacks against it have advantage and melee hits are critical; it saves again at the end of each of its turns.
 */
export type Condition = "prone" | "paralyzed";

/** What a hit may leave on its target: the condition, unless it makes the save (`save`, an id of `stats`) against `dc`. */
export interface ConditionHit {
  condition: Condition;
  save: SaveKey;
  dc: number;
}

/** The save that ends a condition at the end of each turn, and the turns it has lasted. */
export interface ConditionSave {
  save: SaveKey;
  dc: number;
  turns: number;
}

/** What lasts beyond one move in the current battle. */
export interface BattleEffects {
  used: Partial<Record<string, number>>;
  /** Until the hero attacks: enemies attack with disadvantage, and the hero's next attack has advantage. */
  hidden: boolean;
  /** The hero's hide roll with its bonus: an enemy finds them, before it attacks, if its spot check reaches it. */
  hideTotal: number;
  /** Aimed: the hero's next attack this turn has advantage. */
  aiming: boolean;
  /** Position of the marked enemy. */
  marked: number | null;
  /** Extra AC of the shield spell that is up until the hero's next turn (0: none). */
  shield: number;
  /** Enemies asleep, by position. */
  asleep: Readonly<Record<number, boolean>>;
  /** Enemies that won't regenerate on their next turn, by position (hurt by a type in their `stoppedBy`). */
  burned: Readonly<Record<number, boolean>>;
  /** How many times each enemy, by position, used each of its skills. */
  enemyUsed: Readonly<Record<number, Readonly<Record<string, number>>>>;
  /** The hero uses reactions (they can cost MP, so the player can turn them off). */
  reactions: boolean;
  /** What the hero's wisdom save has to reach to wake up from an enemy's sleep; 0: awake. */
  heroAsleep: number;
  /** Turns the hero has slept through. */
  sleptTurns: number;
  /** The round the battle is in; the first is 1. A round ends with the last one in the order. */
  round: number;
  /** The hero's conditions. */
  heroConditions: readonly Condition[];
  /** The saves that end the hero's conditions that last (paralyzed). */
  heroSaves: Readonly<Partial<Record<Condition, ConditionSave>>>;
  /** The enemies' conditions, by position. */
  conditions: Readonly<Record<number, readonly Condition[]>>;
  /**
   * Enemies hidden, by position, with their hide roll (0 or missing: not hidden; a goblin's Nimble Escape): the hero attacks them with
   * disadvantage, and their next attack has advantage. Before attacking one, the hero looks for it: their spot against that roll.
   */
  enemyHidden: Readonly<Record<number, number>>;
}

/** What the hero has left this turn. */
export interface TurnBudget {
  actions: number;
  /** Attacks left of the attack action in progress. */
  attacks: number;
  bonus: boolean;
  /** Comes back at the start of the hero's turn. */
  reaction: boolean;
  /** Extra damage that works once per turn. */
  extra: boolean;
  /** The once-per-turn attack at another enemy (Horde Breaker); missing in older saves, which means spent. */
  second?: boolean;
}

/** Someone with a turn: the hero, or an enemy by position. */
export type Combatant = "hero" | number;

/** What a battle is made of. */
export interface BattleState {
  /** The whole group, defeated ones included (hp 0), so positions never change. */
  enemies: Enemy[];
  /** Turns of each round, from the initiative rolls. */
  order: Combatant[];
  budget: TurnBudget;
  effects: BattleEffects;
}

/** The battle while a move resolves. */
export interface Turn extends BattleState {
  character: Character;
  /** Messages shown to the player. */
  messages: Message[];
  /** Entries for the battle log. */
  log: Message[];
  /** Set by a successful flee. */
  escaped?: boolean;
}

/** 1: advantage; -1: disadvantage; 0: one plain d20. What they do is the game's (`AdvantageRule`). */
export type Advantage = -1 | 0 | 1;

/** `dice`: rolls that many d20 and keeps the best (the worst with disadvantage). `bonus`: one d20, and this is added (or taken away). */
export type AdvantageRule = { dice: number } | { bonus: number };

export interface D20Roll {
  roll: number;
  /** The d20 that doesn't count (0 if only one was rolled). */
  other: number;
  /** All those that don't count, when they are more than one: "8, 3". */
  others?: string;
  /** What advantage added to the roll, or disadvantage took away, in games where it is a fixed number. */
  flat?: number;
  advantage: Advantage;
}

export interface AttackOutcome {
  /** Everything a message needs to explain the roll. */
  check: D20Roll & { bonus: number; ac: number; crit: number };
  result: "miss" | "hit" | "crit";
}

export interface BattleIntro {
  /** Who rolls initiative with disadvantage. */
  surprised?: "hero" | "enemies";
  intro: Message[];
}

/** A weapon hit that landed, as the extra damage sees it. */
export interface Strike {
  index: number;
  crit: boolean;
  advantage: Advantage;
  /** The enemy was already hurt before this hit. */
  wounded: boolean;
}

/** Positions of the enemies a spell is aimed at: one per hit, and the last one repeats. */
export type Targets = readonly [number, ...number[]];
