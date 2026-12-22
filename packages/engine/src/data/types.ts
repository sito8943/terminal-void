import type { ClassStats } from "../types";
import type { EnemyKey, WeaponKey } from "./constants";
import type { AreaKey, RoomKey, ScenarioKey } from "./world";

export interface EnemyTemplate {
  weapon: WeaponKey;
  xpReward: number;
  goldReward: number;
  regenerates?: number;
  boss?: boolean;
  stats: ClassStats;
}

export type EventKind = "surprise" | "battle" | "nothing" | "treasure";

/** Enemies that come together. `minLevel`: the hero's level from which they show up (always, if missing). */
export interface GroupData {
  enemies: readonly EnemyKey[];
  minLevel?: number;
}

/** `enemies`: who can show up alone in this area (exploring or ambushing a camp), all equally likely. */
export interface AreaData {
  enemies: readonly EnemyKey[];
  /** How many attack at once; one is picked, so repeated sizes are more likely. */
  groupSizes: readonly number[];
  /** Who comes when there are two or more: one of these with that size, all equally likely. */
  groups: readonly GroupData[];
  /** Levels the groups here have below the usual (see GROUP_LEVEL_SHARE). */
  groupsBelow?: number;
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
