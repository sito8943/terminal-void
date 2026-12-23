import type { BattleEffects, Character, Combatant, Enemy, Message, TurnBudget } from "../types";

/** The battle while a move resolves. */
export interface Turn {
  character: Character;
  /** The whole group, defeated ones included (hp 0), so positions never change. */
  enemies: Enemy[];
  order: Combatant[];
  budget: TurnBudget;
  effects: BattleEffects;
  /** Messages shown to the player. */
  messages: Message[];
  /** Entries for the battle log. */
  log: Message[];
  /** Set by a successful flee. */
  escaped?: boolean;
}

/** 1: rolls two d20 and keeps the best; -1: the worst; 0: one d20. */
export type Advantage = -1 | 0 | 1;

export interface D20Roll {
  roll: number;
  /** The d20 that doesn't count (0 if only one was rolled). */
  other: number;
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
