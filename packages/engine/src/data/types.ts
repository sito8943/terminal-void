import type { EnemyKey } from "./constants";
import type { AreaKey, RoomKey, ScenarioKey } from "./world";

export type EventKind = "surprise" | "battle" | "nothing" | "treasure";

/** Who comes, alone or together. */
export interface GroupData {
  enemies: readonly EnemyKey[];
  /** The hero's level from which they show up (always, if missing). */
  minLevel?: number;
  /** The hero's last level at which they show up (always, if missing). */
  maxLevel?: number;
  /** How often, compared with the rest (default: 1). */
  weight?: number;
}

export interface AreaData {
  /** Recommended levels for a hero alone, first and last. */
  levels: readonly [number, number];
  groups: readonly GroupData[];
}

export interface ScenarioData {
  area: AreaKey;
}

/** Something to try once in a room: force a locked chest or decipher an old inscription. */
export type RoomFeature = "chest" | "inscription";

/** A room belongs to one scenario; `exits` are the rooms the hero can walk to from here. */
export interface RoomData {
  scenario: ScenarioKey;
  exits: readonly RoomKey[];
  feature?: RoomFeature;
  /** Waits here, instead of the explore roll, until the hero defeats it. */
  boss?: EnemyKey;
}
