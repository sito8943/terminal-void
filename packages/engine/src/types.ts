// Shared engine types. Everything is plain data (JSON-serializable) and treated as immutable.

/** Base stats of a class and how they grow per level. */
export interface ClassStats {
  name: string;
  hp: number;
  mp: number;
  atk: number;
  defense: number;
  hpMultiplier: number;
  mpMultiplier: number;
  atkMultiplier: number;
  defenseMultiplier: number;
}

export interface Weapon {
  name: string;
  damage: number;
}

export interface Item {
  name: string;
  description: string;
  type: "potion";
  effect: { hp?: number; mp?: number };
}

export interface Character {
  name: string;
  stats: ClassStats;
  weapon: Weapon;
  inventory: Item[];
  level: number;
  hp: number;
  mp: number;
  xp: number;
  gold: number;
  /** Sorted, unique enemy names. */
  defeatedEnemies: string[];
}

export interface Enemy {
  name: string;
  stats: ClassStats;
  weapon: Weapon;
  level: number;
  hp: number;
  xpReward: number;
  goldReward: number;
}

export type Phase = { kind: "explore" } | { kind: "battle"; enemy: Enemy };

export interface GameState {
  character: Character | null;
  phase: Phase;
  /** Battle log, oldest first, capped at LOG_LIMIT entries. */
  log: string[];
}

export type Tone = "info" | "story" | "good" | "bad" | "warn" | "error";

export interface Message {
  text: string;
  tone: Tone;
}
