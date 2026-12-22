// Shared engine types. Everything is plain data (JSON-serializable) and treated as immutable.
// The engine holds no user-facing text: content has ids, messages have keys (see messages/types.ts).

import type { SkillKey } from "./data/constants";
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
  /** A boss's reward: better than anything in the shop, and it can't be sold. */
  legendary?: boolean;
}

/** Spells never miss and can't be dodged; they cost MP. */
export interface Spell {
  id: string;
  /** Class that knows it. */
  class: string;
  /** Hero level at which it is learned. */
  level: number;
  /** `enemy`: one enemy, `enemies`: the ones standing, `random`: each hit picks one, `self`: the caster. */
  target: "enemy" | "enemies" | "random" | "self";
  cost: number;
  /** Doesn't take the hero's turn. */
  free?: boolean;
  /** `random`: how many hits. */
  hits?: number;
  /** `enemies`: how many at most (default: all). */
  maxTargets?: number;
  /** Damage (per hit) or healing at level 1, for the spells that roll it. */
  power?: Dice;
  /** Added per level after the first (shared between `hits`). */
  powerPerLevel?: number;
  /** Share of the damage dealt that heals the caster. */
  drain?: number;
  /** Stops the next regeneration of the enemies it hits. */
  fire?: boolean;
}

/** Class moves with limited uses per battle. No MP. */
export interface Skill {
  id: string;
  /** Class that knows it. */
  class: string;
  /** Hero level at which it is learned. */
  level: number;
  target: "enemy" | "enemies" | "self";
  /** Times it can be used in one battle. */
  uses: number;
  /** Doesn't take the hero's turn. */
  free: boolean;
  /** Works by itself when needed; the player never picks it. */
  passive?: boolean;
  /** Healing or extra damage at level 1, for the skills that roll. */
  power?: Dice;
  /** Added per level after the first. */
  powerPerLevel?: number;
}

/** What the hero's skills left going in the current battle. */
export interface BattleEffects {
  used: Partial<Record<SkillKey, number>>;
  /** Until the end of the hero's next move: harder to hit, and an attack is a critical hit. */
  hidden: boolean;
  /** Reckless Attack: less DEF until the hero's next move. */
  reckless: boolean;
  /** Uncanny Dodge: less damage taken until the end of the round. */
  guarded: boolean;
  /** Evasion: no enemy can hit until the end of the round. */
  evading: boolean;
  /** Position of the enemy with Hunter's Mark. */
  marked: number | null;
  /** Shield spell: extra DEF until the end of the round. */
  shielded: boolean;
  /** Turns left asleep, by enemy position. Damage wakes them. */
  asleep: Readonly<Record<number, number>>;
  /** Enemies that won't regenerate on their next turn, by position (fire). */
  burned: Readonly<Record<number, boolean>>;
  /** Enemies that lose their next turn, by position (Cunning Strike). */
  stunned: Readonly<Record<number, boolean>>;
  /** Turns the boss has spent attacking or gathering power (see isCharged). */
  bossTurns: number;
  /** The boss already raised the dead. */
  raised: boolean;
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
  /** The equipped one. */
  weapon: Weapon;
  /** The other weapons in the bag, never two with the same id nor the equipped one. Newest last. */
  spareWeapons: Weapon[];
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
  /** Share of its max HP it recovers at the start of each of its turns (trolls). */
  regenerates?: number;
  /** Gathers power, raises the dead, and can't be put to sleep or dazed. */
  boss?: boolean;
}

/**
 * `encounter`: enemies that haven't seen the hero, who can fight or sneak past.
 * `battle.enemies`: the whole group, defeated ones included (hp 0).
 * `battle.heroFirst`: initiative result — who acts first every round.
 * `camp.turns`: rest turns taken in the current camp (ambush risk grows with it).
 */
export type Phase =
  | { kind: "explore" }
  | { kind: "encounter"; enemies: Enemy[] }
  | { kind: "battle"; enemies: Enemy[]; heroFirst: boolean; effects: BattleEffects }
  | { kind: "camp"; turns: number };

export type BattlePhase = Extract<Phase, { kind: "battle" }>;

export interface GameState {
  character: Character | null;
  phase: Phase;
  /** Room the hero stands in. */
  room: RoomKey;
  /** Where the hero wakes up after a defeat: the last room where they made camp, else START_ROOM. */
  respawn: RoomKey;
  /** Rooms whose chest or inscription is already used up. */
  searched: RoomKey[];
  /** Battle log, oldest first, capped at LOG_LIMIT entries. */
  log: Message[];
}

export type Tone = "info" | "story" | "good" | "bad" | "warn" | "error";
