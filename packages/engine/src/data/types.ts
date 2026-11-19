import type { ClassStats } from "../types";
import type { WeaponKey } from "./constants";

export interface EnemyTemplate {
  name: string;
  weapon: WeaponKey;
  xpReward: number;
  goldReward: number;
  stats: ClassStats;
}

export type EventKind = "battle" | "nothing" | "treasure";
