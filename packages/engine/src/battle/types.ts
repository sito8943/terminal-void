import type { Rng } from "../rng";
import type { Character, Enemy, Message } from "../types";

export type Fighter = Character | Enemy;

/** Battle state while a round resolves. */
export interface Turn {
  character: Character;
  enemy: Enemy;
  /** Messages shown to the player. */
  messages: Message[];
  /** Entries for the battle log. */
  log: Message[];
  /** Set by a successful flee. */
  escaped?: boolean;
}

/** The hero's part of a round (attack, potion, flee). */
export type HeroMove = (turn: Turn, rng: Rng) => Turn;
