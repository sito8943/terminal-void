import type { ClassStats } from "../types";
import type { EnemyKey, WeaponKey } from "./constants";
import type { AreaKey, RoomKey, ScenarioKey } from "./world";

export interface EnemyTemplate {
  weapon: WeaponKey;
  xpReward: number;
  goldReward: number;
  regenerates?: number;
  stats: ClassStats;
}

export type EventKind = "surprise" | "battle" | "nothing" | "treasure";

/** `enemies`: who can show up in this area (exploring or ambushing a camp), all equally likely. */
export interface AreaData {
  enemies: readonly EnemyKey[];
  /** How many attack at once; one is picked, so repeated sizes are more likely. */
  groupSizes: readonly number[];
}

export interface ScenarioData {
  area: AreaKey;
}

/** A room belongs to one scenario; `exits` are the rooms the hero can walk to from here. */
export interface RoomData {
  scenario: ScenarioKey;
  exits: readonly RoomKey[];
}
