import type { ClassStats } from "../types";
import type { WeaponKey } from "./constants";

export interface EnemyTemplate {
  weapon: WeaponKey;
  xpReward: number;
  goldReward: number;
  stats: ClassStats;
}

export type EventKind = "surprise" | "battle" | "nothing" | "treasure";
