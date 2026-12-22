import type { SkillKey } from "../data";
import type { Rng } from "../rng";
import type { BattleEffects, Character, Enemy, Message } from "../types";

export type Fighter = Character | Enemy;

/** Battle state while a round resolves. */
export interface Turn {
  character: Character;
  /** The whole group, defeated ones included (hp 0), so positions never change. */
  enemies: Enemy[];
  effects: BattleEffects;
  /** Messages shown to the player. */
  messages: Message[];
  /** Entries for the battle log. */
  log: Message[];
  /** Set by a successful flee. */
  escaped?: boolean;
}

/** The hero's part of a round (attack, potion, flee). */
export type HeroMove = (turn: Turn, rng: Rng) => Turn;

/** Changes to one strike: lowest d20 that crits, extra DEF for the target, share of the damage dealt. */
export interface StrikeBonus {
  crit?: number;
  defense?: number;
  share?: number;
}

export interface HeroStrikeOptions {
  /** Skill whose extra damage is added if it lands. */
  extra?: SkillKey;
  /** Lowest d20 that crits, if easier than usual. */
  crit?: number;
  /** Share of the damage dealt. */
  share?: number;
}
