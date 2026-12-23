import type { Character, Message } from "../types";

/** The hero after a reward, and what to tell the player. */
export interface Rewarded {
  character: Character;
  messages: Message[];
}
