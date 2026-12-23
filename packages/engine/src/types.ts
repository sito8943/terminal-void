// Shared engine types. Everything is plain data (JSON-serializable) and treated as immutable.
// The engine holds no user-facing text: content has ids, messages have keys (see messages/types.ts).

import type { SkillKey } from "./data/constants";
import type { RoomKey } from "./data/world";
import type { Message } from "./messages/types";

export type { Message, MessageKey, MessageParams, Name, Names, Ref, RefKind } from "./messages/types";

/** What a class gives the hero. `id` names it (translated by the UI). */
export interface ClassStats {
  id: string;
  /** Faces of the die that gives HP on each level. */
  hitDie: number;
  /** Added to the initiative roll. */
  initiative: number;
  /** AC by level: [from this level, AC]. */
  armor: readonly (readonly [number, number])[];
  /** Added to weapon attack rolls (not to damage). */
  attackBonus?: number;
  /** Has MP. */
  caster?: boolean;
}

/** Abilities enemies roll saves with. */
export type SaveKey = "dex" | "con" | "wis";

/** An enemy's fixed numbers. */
export interface EnemyStats {
  hp: number;
  ac: number;
  /** Added to its initiative roll. */
  initiative: number;
  /** `count`: how many it makes on each turn. */
  attack: { bonus: number; damage: Dice; count: number };
  /** Added to the d20 against the hero's spells. */
  saves: Record<SaveKey, number>;
  /** HP it recovers at the start of each of its turns. */
  regenerates?: number;
  /** Never sleeps, so Sleep doesn't work on it. */
  sleepless?: boolean;
  /** Raises the dead once. */
  boss?: boolean;
  xpReward: number;
  goldReward: number;
}

/** Dice notation NdS+B. `count: 0` means a flat value (`bonus`). */
export interface Dice {
  count: number;
  sides: number;
  bonus: number;
}

export interface Weapon {
  id: string;
  /** Rolled on every hit; the hero's bonuses are added to it. */
  damage: Dice;
  /** Added to attack and damage rolls. */
  bonus?: number;
  /** Lowest attack d20 that is a critical hit (default: CRIT_ROLL). */
  crit?: number;
  /** Added to spell attacks and to the save against the hero's spells. */
  spellBonus?: number;
  /** A boss's reward: better than anything in the shop, and it can't be sold. */
  legendary?: boolean;
}

export interface Spell {
  id: string;
  /** Class that knows it. */
  class: string;
  /** Hero level at which it is learned. */
  level: number;
  target: "enemy" | "enemies" | "self";
  /** MP. */
  cost: number;
  /** `attack`: d20 + bonus against AC. An ability: the enemy saves, for half of the damage. `none`: always works. */
  roll: "attack" | "none" | SaveKey;
  /** Used by itself on an enemy's turn; the rest take the hero's action. */
  reaction?: boolean;
  /** How many times it hits. Each hit can have its own target; if that one has fallen, it goes to the next enemy. */
  hits?: number;
  /** `enemies`: how many at most (default: all). */
  maxTargets?: number;
  /** Damage of each hit. */
  power?: Dice;
  /** Rolls more dice at higher levels (see CANTRIP_LEVELS). */
  cantrip?: boolean;
  /** Share of the damage dealt that heals the caster. */
  drain?: number;
  /** Stops the next regeneration of the enemies it hurts. */
  fire?: boolean;
}

/** Class features. */
export interface Skill {
  id: string;
  /** Class that knows it. */
  class: string;
  /** Hero level at which it is learned. */
  level: number;
  target: "enemy" | "self";
  /** What it takes from the turn. `passive` and `reaction` work by themselves; the player never picks them. */
  cost: "bonus" | "free" | "passive" | "reaction";
  /** Times it can be used in one battle (no limit, if missing). */
  uses?: number;
  /** Healing or extra damage, for the ones that roll (see skillDice). */
  power?: Dice;
}

/** What lasts beyond one move in the current battle. */
export interface BattleEffects {
  used: Partial<Record<SkillKey, number>>;
  /** Until the hero attacks: enemies attack with disadvantage, and the hero's next attack has advantage. */
  hidden: boolean;
  /** Steady Aim: the hero's next attack this turn has advantage. */
  aiming: boolean;
  /** Position of the enemy with Hunter's Mark. */
  marked: number | null;
  /** Shield spell: extra AC until the hero's next turn. */
  shielded: boolean;
  /** Enemies asleep, by position. */
  asleep: Readonly<Record<number, boolean>>;
  /** Enemies that won't regenerate on their next turn, by position (fire). */
  burned: Readonly<Record<number, boolean>>;
  /** The boss already raised the dead. */
  raised: boolean;
  /** The hero uses reactions (Shield costs MP, so the player can turn them off). */
  reactions: boolean;
}

/** What the hero has left this turn. */
export interface TurnBudget {
  actions: number;
  /** Attacks left of the attack action in progress. */
  attacks: number;
  bonus: boolean;
  /** Comes back at the start of the hero's turn. */
  reaction: boolean;
  /** Extra damage that works once per turn (Sneak Attack, Colossus Slayer). */
  extra: boolean;
}

/** Someone with a turn: the hero, or an enemy by position. */
export type Combatant = "hero" | number;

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

export interface Enemy extends EnemyStats {
  id: string;
  /** Tells apart enemies of the same type in a group (Goblin 1, Goblin 2). */
  number?: number;
  /** HP left; `hp` changes, `maxHp` doesn't. */
  maxHp: number;
}

/**
 * `encounter`: enemies that haven't seen the hero, who can fight or sneak past.
 * `battle.enemies`: the whole group, defeated ones included (hp 0).
 * `battle.order`: turns of each round, from the initiative rolls. The state only stops on the hero's turn.
 * `camp.turns`: rest turns taken in the current camp (ambush risk grows with it).
 */
export type Phase =
  | { kind: "explore" }
  | { kind: "encounter"; enemies: Enemy[] }
  | { kind: "battle"; enemies: Enemy[]; order: Combatant[]; budget: TurnBudget; effects: BattleEffects }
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
