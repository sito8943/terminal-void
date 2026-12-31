import type { BattleState } from "../battle/types";
import type { Character } from "../character/types";
import type { Enemy } from "../enemies/types";
import type { Message } from "../messages/types";
import type { QuestOffer, QuestProgress } from "../quests/types";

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
  /** Quests accepted and not completed, by id (missing: none). */
  quests?: Readonly<Record<string, QuestProgress>>;
  /** Completed quests. */
  questsDone?: readonly string[];
  /** Quests the hero said "not now" to: they are offered after the others. */
  declined?: readonly string[];
  /** The quest an NPC just offered. Any action but accept or decline clears it. */
  offer?: QuestOffer;
  /** Battle log, oldest first, capped at LOG_LIMIT entries. */
  log: Message[];
}
