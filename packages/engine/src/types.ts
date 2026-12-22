// Shared engine types. Everything is plain data (JSON-serializable) and treated as immutable.
// The engine holds no user-facing text: content has ids, messages have keys (see messages/types.ts).

import type { RoomKey } from "./data/world";
import type { Message } from "./messages/types";

export type { Message, MessageKey, MessageParams, Name, Names, Ref, RefKind } from "./messages/types";

/** Base stats of a class and how they grow per level. `id` names it (translated by the UI). */
export interface ClassStats {
  id: string;
  hp: number;
  mp: number;
  atk: number;
  defense: number;
  hpMultiplier: number;
  mpMultiplier: number;
  atkMultiplier: number;
  defenseMultiplier: number;
}

/** Dice notation NdS+B. `count: 0` means a flat value (`bonus`). */
export interface Dice {
  count: number;
  sides: number;
  bonus: number;
}

export interface Weapon {
  id: string;
  /** Rolled on every hit and added to attack power. */
  damage: Dice;
  /** Lowest attack d20 that is a critical hit (default: CRIT_ROLL). */
  crit?: number;
  /** Extra DEF while wielding it. */
  defense?: number;
  /** Added to every spell cast while wielding it. */
  spellPower?: number;
}

/** Spells never miss and can't be dodged; they cost MP. */
export interface Spell {
  id: string;
  /** Class that knows it. */
  class: string;
  /** `enemy`: one enemy, `enemies`: every enemy standing, `self`: heals the caster. */
  target: "enemy" | "enemies" | "self";
  cost: number;
  /** Damage or healing at level 1. */
  power: Dice;
  /** Added per level after the first. */
  powerPerLevel: number;
}

export interface Item {
  id: string;
  type: "potion";
  effect: { hp?: Dice; mp?: Dice };
}

export interface Character {
  /** Player-chosen name (never translated). */
  name: string;
  stats: ClassStats;
  weapon: Weapon;
  inventory: Item[];
  level: number;
  hp: number;
  mp: number;
  xp: number;
  gold: number;
  /** Sorted, unique enemy ids (or raw names imported from the Python game). */
  defeatedEnemies: string[];
}

export interface Enemy {
  id: string;
  /** Tells apart enemies of the same type in a group (Goblin 1, Goblin 2). */
  number?: number;
  stats: ClassStats;
  weapon: Weapon;
  level: number;
  hp: number;
  xpReward: number;
  goldReward: number;
}

/**
 * `enemies`: the whole group, defeated ones included (hp 0).
 * `heroFirst`: initiative result — who acts first every round.
 */
/** `turns`: rest turns taken in the current camp (ambush risk grows with it). */
export type Phase =
  | { kind: "explore" }
  | { kind: "battle"; enemies: Enemy[]; heroFirst: boolean }
  | { kind: "camp"; turns: number };

export interface GameState {
  character: Character | null;
  phase: Phase;
  /** Room the hero stands in. */
  room: RoomKey;
  /** Where the hero wakes up after a defeat: the last room where they made camp, else START_ROOM. */
  respawn: RoomKey;
  /** Battle log, oldest first, capped at LOG_LIMIT entries. */
  log: Message[];
}

export type Tone = "info" | "story" | "good" | "bad" | "warn" | "error";
