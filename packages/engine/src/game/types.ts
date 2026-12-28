import type { BattleState } from "../battle/types";
import type { Character } from "../character/types";
import type { Enemy } from "../enemies/types";
import type { Message } from "../messages/types";

/**
 * `encounter`: enemies that haven't seen the hero, who can fight or sneak past.
 * `battle.enemies`: the whole group, defeated ones included (hp 0).
 * `battle.order`: turns of each round, from the initiative rolls. The state only stops on the hero's turn.
 * `camp.turns`: rest turns taken in the current camp (ambush risk grows with it).
 */
export type Phase =
  | { kind: "explore" }
  | { kind: "encounter"; enemies: Enemy[] }
  | ({ kind: "battle" } & BattleState)
  | { kind: "camp"; turns: number };

export type BattlePhase = Extract<Phase, { kind: "battle" }>;

export interface GameState {
  character: Character | null;
  phase: Phase;
  /** Room the hero stands in. */
  room: string;
  /** Rooms the hero has been in, in the order they were found. The map shows them. */
  visited: string[];
  /** Where the hero wakes up after a defeat: the last room where they made camp, else the start room. */
  respawn: string;
  /** Rooms whose feature is already used up. */
  searched: string[];
  /** NPCs that already gave what they give (missing: none). */
  given?: readonly string[];
  /** Battle log, oldest first, capped at LOG_LIMIT entries. */
  log: Message[];
}
