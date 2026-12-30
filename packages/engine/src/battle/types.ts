import type { Character } from "../character/types";
import type { Defenses } from "../damage/types";
import type { Dice } from "../dice/types";
import type { Source } from "../effects/types";
import type { Enemy } from "../enemies/types";
import type { Message } from "../messages/types";
import type { SaveKey } from "../stats/types";

/** An id of the game's `conditions` (or, in games without that table, `prone` or `paralyzed`: see BUILT_IN_CONDITIONS). */
export type Condition = string;

/** Better or worse d20s. */
export type Edge = "advantage" | "disadvantage";

/** How a condition ends. `ownTurn`: at the start of its next turn. `save`: a save at the start of each of its turns, against what caused it. `damage`: when hurt. `turns`: after that many of its turns. `attacked`: after the next attack roll against it. */
export type ConditionEnd = "ownTurn" | "save" | "damage" | "attacked" | { readonly turns: number };

/**
 * What a condition does, piece by piece; all optional. Its creature is whoever has it.
 * D&D's Prone: `{ attacksAgainst: { melee: "advantage", ranged: "disadvantage" }, ownAttacks: "disadvantage", ends: ["ownTurn"] }`.
 */
export interface ConditionStats {
  readonly id: string;
  /** Attacks against it, the same from up close and from afar, or each its own. */
  readonly attacksAgainst?: Edge | { readonly melee?: Edge; readonly ranged?: Edge };
  /** Its own attack rolls. */
  readonly ownAttacks?: Edge;
  /** Its checks (hiding, looking for someone hidden). */
  readonly checks?: "disadvantage";
  /** Its saves, by stat: worse, or failed without a roll. */
  readonly saves?: Readonly<Record<string, "disadvantage" | "fail">>;
  /** It loses its turns, and takes no reactions. */
  readonly skipsTurn?: boolean;
  /** It takes no reactions. */
  readonly noReactions?: boolean;
  /** It can't attack (weapons, attack spells); it can still use skills and other spells. */
  readonly cantAttack?: boolean;
  /** It can't flee the battle. */
  readonly cantFlee?: boolean;
  /** Hits on it from up close are critical. */
  readonly meleeCrits?: boolean;
  /** Added to the damage of its weapon hits, or its attacks (D&D's Rage: 2). */
  readonly damageBonus?: number;
  /** The modifier of this stat, 1 at least, on its weapon attack rolls (D&D's Sacred Weapon). Heroes only. */
  readonly attackStat?: string;
  /** Its spells that roll to attack (D&D's Innate Sorcery). Heroes only. */
  readonly spellAttacks?: Edge;
  /** Added to what others must reach to save from its spells. Heroes only. */
  readonly spellDc?: number;
  /** Damage types it takes less of while it lasts, like the `resists` of a race or an enemy (Rage: the physical ones); it goes before theirs, and they don't add up. */
  readonly resists?: Defenses["resists"];
  /** Damage it takes at the start of each of its turns (not D&D: for a game's Burning or Bleeding). */
  readonly hurts?: { readonly dice: Dice; readonly damageType?: string };
  /** How it ends; none: at the end of the battle. A `save` ends it after CONDITION_TURNS anyway. */
  readonly ends?: readonly ConditionEnd[];
}

/** What a hit may leave on its target: the condition, unless it makes the save (`save`, an id of `stats`) against `dc`. */
export interface ConditionHit {
  condition: Condition;
  save: SaveKey;
  dc: number;
}

/** The turns a condition has lasted, and the save that ends it, when what caused it had one. */
export interface ConditionSave {
  save?: SaveKey;
  dc?: number;
  turns: number;
  /** What it turns into if its creature fails the save at the start of its next turn. */
  becomes?: Condition;
  /** The spell the hero keeps up that left it: it goes when that one ends. */
  spell?: string;
}

/** What lasts beyond one move in the current battle. */
export interface BattleEffects {
  used: Partial<Record<string, number>>;
  /** Until the hero attacks: enemies attack with disadvantage, and the hero's next attack has advantage. */
  hidden: boolean;
  /** The hero's hide roll with its bonus: an enemy finds them, before it attacks, if its spot check reaches it. */
  hideTotal: number;
  /** Aimed: the hero's next attack this turn has advantage. */
  aiming: boolean;
  /** Position of the marked enemy. */
  marked: number | null;
  /** Extra AC of the shield spell that is up until the hero's next turn (0: none). */
  shield: number;
  /** Enemies that won't regenerate on their next turn, by position (hurt by a type in their `stoppedBy`). */
  burned: Readonly<Record<number, boolean>>;
  /** How many times each enemy, by position, used each of its skills. */
  enemyUsed: Readonly<Record<number, Readonly<Record<string, number>>>>;
  /** The hero uses reactions (they can cost MP, so the player can turn them off). */
  reactions: boolean;
  /** The round the battle is in; the first is 1. A round ends with the last one in the order. */
  round: number;
  /** The hero's conditions. */
  heroConditions: readonly Condition[];
  /** How long each of the hero's conditions has lasted, and the save that ends it. */
  heroSaves: Readonly<Partial<Record<Condition, ConditionSave>>>;
  /** The enemies' conditions, by position. */
  conditions: Readonly<Record<number, readonly Condition[]>>;
  /** The same as heroSaves for the enemies, by position. */
  enemySaves: Readonly<Record<number, Readonly<Partial<Record<Condition, ConditionSave>>>>>;
  /**
   * Enemies hidden, by position, with their hide roll (0 or missing: not hidden; a goblin's Nimble Escape): the hero attacks them with
   * disadvantage, and their next attack has advantage. Before attacking one, the hero looks for it: their spot against that roll.
   */
  enemyHidden: Readonly<Record<number, number>>;
  /** The shield spell that is up (see `shield`), for the spells it stops. Missing in older saves, like the ones below. */
  shieldSpell?: string | null;
  /** Positions of the enemies that ran away since their last turn: they have no reaction left to run again. */
  ran?: readonly number[];
  /** The spell the hero is keeping up. (This and the ones below are missing in older saves.) */
  concentration?: string | null;
  /** HP that go before the hero's own; they don't add up, and end with the battle. */
  tempHp?: number;
  /** The die the hero keeps for a d20 that fails, and the skill that gave it. */
  inspired?: { readonly by: Source; readonly dice: Dice } | null;
  /** The beast the hero is: an id of `enemies`. */
  form?: string | null;
}

/** Attacks a skill gives with their own dice. */
export interface UnarmedStrikes {
  readonly count: number;
  readonly damage: Dice;
  readonly damageType?: string;
}

/** What the hero has left this turn. */
export interface TurnBudget {
  actions: number;
  /** Attacks left of the attack action in progress. */
  attacks: number;
  bonus: boolean;
  /** Comes back at the start of the hero's turn. */
  reaction: boolean;
  /** Extra damage that works once per turn. */
  extra: boolean;
  /** Strikes with dice of their own, after the attacks of the action. */
  unarmed?: UnarmedStrikes;
  /** The last weapon hit of this turn, for the spells cast right after one. */
  hit?: { readonly index: number; readonly crit: boolean; readonly ranged: boolean };
  /** The next spell takes the bonus action. */
  quickened?: boolean;
  /** Spells that cost MP this turn: one has been cast, or no more can be (after a quickened one). */
  costly?: "cast" | "closed";
  /** The once-per-turn attack at another enemy (Horde Breaker); missing in older saves, which means spent. */
  second?: boolean;
}

/** Someone with a turn: the hero, or an enemy by position. */
export type Combatant = "hero" | number;

/** What a battle is made of. */
export interface BattleState {
  /** The whole group, defeated ones included (hp 0), so positions never change. */
  enemies: Enemy[];
  /** Turns of each round, from the initiative rolls. */
  order: Combatant[];
  budget: TurnBudget;
  effects: BattleEffects;
  /** A sparring fight: how it ends (missing: a real battle). */
  spar?: BattleSpar;
}

/** What a sparring fight needs to end: the room's rules, defaults filled in. */
export interface BattleSpar {
  onLoss: "keep" | "respawn";
  xpShare: number;
}

/** The battle while a move resolves. */
export interface Turn extends BattleState {
  character: Character;
  /** Messages shown to the player. */
  messages: Message[];
  /** Entries for the battle log. */
  log: Message[];
  /** Set by a successful flee. */
  escaped?: boolean;
}

/** 1: advantage; -1: disadvantage; 0: one plain d20. What they do is the game's (`AdvantageRule`). */
export type Advantage = -1 | 0 | 1;

/** `dice`: rolls that many d20 and keeps the best (the worst with disadvantage). `bonus`: one d20, and this is added (or taken away). */
export type AdvantageRule = { dice: number } | { bonus: number };

export interface D20Roll {
  roll: number;
  /** The d20 that doesn't count (0 if only one was rolled). */
  other: number;
  /** All those that don't count, when they are more than one: "8, 3". */
  others?: string;
  /** What advantage added to the roll, or disadvantage took away, in games where it is a fixed number. */
  flat?: number;
  advantage: Advantage;
}

export interface AttackOutcome {
  /** Everything a message needs to explain the roll. */
  check: D20Roll & { bonus: number; ac: number; crit: number };
  result: "miss" | "hit" | "crit";
}

export interface BattleIntro {
  /** Who rolls initiative with disadvantage. */
  surprised?: "hero" | "enemies";
  intro: Message[];
  /** A sparring fight. */
  spar?: BattleSpar;
}

/** A hit that landed, of the weapon or a spell, as the extra damage sees it. */
export interface Strike {
  index: number;
  crit: boolean;
  advantage: Advantage;
  /** The enemy was already hurt before this hit. */
  wounded: boolean;
  /** Of a spell: only the extra damage with `spells` lands. */
  spell?: boolean;
  /** Of the weapon or the spell. */
  damageType?: string;
}
