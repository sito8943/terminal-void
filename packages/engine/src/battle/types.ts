import type { Character, Enemy } from "../types";

export type Fighter = Character | Enemy;

export interface Turn {
  character: Character;
  enemy: Enemy;
  /** Lines shown to the player. */
  lines: string[];
  /** Lines written to the battle log (defaults to `lines`). */
  logLines?: string[];
}
