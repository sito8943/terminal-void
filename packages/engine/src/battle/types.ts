import type { Rng } from "../rng";
import type { Character, Enemy, Message } from "../types";

export type Fighter = Character | Enemy;

/** Battle state while a round resolves. */
export interface Turn {
  character: Character;
  /** The whole group, defeated ones included (hp 0), so positions never change. */
  enemies: Enemy[];
  /** Messages shown to the player. */
  messages: Message[];
  /** Entries for the battle log. */
  log: Message[];
  /** Set by a successful flee. */
  escaped?: boolean;
}

/** The hero's part of a round (attack, potion, flee). */
export type HeroMove = (turn: Turn, rng: Rng) => Turn;
