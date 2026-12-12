import type { ClassStats } from "../types";
import type { WeaponKey } from "./constants";
import type { AreaKey, RoomKey, ScenarioKey } from "./world";

export interface EnemyTemplate {
  weapon: WeaponKey;
  xpReward: number;
  goldReward: number;
  stats: ClassStats;
}

export type EventKind = "surprise" | "battle" | "nothing" | "treasure";

export interface ScenarioData {
  area: AreaKey;
}

/** A room belongs to one scenario; `exits` are the rooms the hero can walk to from here. */
export interface RoomData {
  scenario: ScenarioKey;
  exits: readonly RoomKey[];
}
