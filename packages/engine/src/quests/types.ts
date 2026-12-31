import type { QuestObjective } from "../game-data";

/** An accepted quest, one entry of each list per objective. `kills` counts only for defeat objectives. */
export interface QuestProgress {
  met: readonly boolean[];
  kills: readonly number[];
}

/** A quest an NPC is offering. */
export interface QuestOffer {
  npc: string;
  quest: string;
}

/** How one objective of a quest stands for a hero. */
export interface ObjectiveState {
  objective: QuestObjective;
  met: boolean;
  /** Defeated so far, out of `count` (for the other objectives: 1 once met). */
  kills: number;
  count: number;
  /** It can progress now (false for a quest that is not active and, with `inOrder`, for all but the first one not met). */
  open: boolean;
}

/** Something that happened that can meet objectives. */
export type QuestEvent = { kind: "go"; room: string } | { kind: "talk"; npc: string } | { kind: "defeat"; enemy: string };
