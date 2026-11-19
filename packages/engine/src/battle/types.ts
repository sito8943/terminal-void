import type { Character, Enemy, Message } from "../types";

export type Fighter = Character | Enemy;

export interface Turn {
  character: Character;
  enemy: Enemy;
  /** Messages shown to the player. */
  messages: Message[];
  /** Entries written to the battle log (defaults to `messages`). */
  logEntries?: Message[];
}
