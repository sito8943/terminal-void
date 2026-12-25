// Shared engine types. Everything is plain data (JSON-serializable) and treated as immutable.
// The engine holds no user-facing text: content has ids, messages have keys (see messages/types.ts).

import type { Message } from "./messages/types";

export type { Message, MessageKey, MessageParams, Name, Names, Ref, RefKind } from "./messages/types";

/** What a class gives the hero. `id` names it (translated by the UI). */
export interface ClassStats {
  id: string;
  /** Faces of the die that gives HP on each level. */
  hitDie: number;
  /** Added to the initiative roll, on top of the modifier of `rules.statFor.initiative`. */
  initiative?: number;
  /** AC by level: [from this level, AC], before the modifier of `rules.statFor.armor`. */
  armor: readonly (readonly [number, number])[];
  /** The most the modifier of `rules.statFor.armor` adds to AC (heavy armor: 0; all of it, if missing). */
  armorStatMax?: number;
  /** Added to weapon attack rolls (not to damage). */
  attackBonus?: number;
  /** Added to max HP for every level. */
  hpPerLevel?: number;
  /** Added to the max MP for every level, if the class has spells. */
  mpPerLevel?: number;
  /** Saves it is good at, as in D&D: proficiency is added to them (none, if missing). */
  saves?: readonly SaveKey[];
  /** The id of `stats` its weapon attacks, damage and spells use; it goes up at `rules.statIncreases`. */
  mainStat?: string;
  /** Its scores, by id of `stats` (10 for one missing). On a hero, with what the race adds. */
  stats?: Readonly<Record<string, number>>;
}

/** Whether the hero is a man, a woman or what the game has. It changes names and portraits, no numbers. */
export interface GenderData {
  id: string;
}

/** What a race adds to the class of the hero, and what damage types do to it. `id` names it. A game may have no races. */
export interface RaceStats extends Defenses {
  id: string;
  /** Added to the class's scores, by id of `stats`. */
  stats?: Readonly<Record<string, number>>;
  /** Max HP for every level. */
  hpPerLevel?: number;
  /** Max MP for every level, only for classes with spells. */
  mpPerLevel?: number;
  /** Added to the initiative roll. */
  initiative?: number;
  /** Added to AC. */
  armor?: number;
  /** Added to weapon attack rolls (not to damage). */
  attackBonus?: number;
  /** How much of any healing the hero gets, above 0: 0.5 is half (1 if missing). */
  healing?: number;
}

/** What a save is rolled with: an id of `stats`. */
export type SaveKey = string;

/** Ids of `damageTypes` that hurt more, less, nothing, or heal. Weak and resists on the same type cancel out. */
export interface Defenses {
  /** Takes `rules.damage.weak` times the damage. */
  weak?: readonly string[];
  /** Takes `rules.damage.resists` times the damage. */
  resists?: readonly string[];
  /** Takes none of it. */
  immune?: readonly string[];
  /** Heals that much instead. */
  absorbs?: readonly string[];
}

/** A row of `stats` (Strength, Dexterity…): only its id and its texts for now. */
export type StatData = Readonly<Record<string, never>>;

/** A row of `damageTypes`: only its id and its texts for now. */
export type DamageTypeData = Readonly<Record<string, never>>;

/** A kind of enemy (undead, beast…): the defenses and traits its enemies share, on top of their own. */
export interface EnemyType extends Defenses {
  /** How much of any healing they get: 0.5 is half, -1 hurts them instead (1 if missing). */
  healing?: number;
  /** Its enemies never sleep. */
  sleepless?: boolean;
}

/** When a mechanic fires: every field given has to hold. */
export interface MechanicCondition {
  /** Its HP is at this share of its max or less (0.5 is half). */
  hpBelow?: number;
  /** The battle is at this round or later (the first is 1). */
  fromRound?: number;
  /** Every other enemy has fallen. */
  alone?: boolean;
  /** It has at least this much MP. */
  mpAtLeast?: number;
}

/**
 * An enemy casts a spell (`cast`) or uses a skill (`use`) when its condition holds, at the start of its turn, `uses` times a battle
 * (1 if missing). It needs no MP, HP or uses of the skill; `cost` is what it takes from the turn (nothing, if missing).
 * With `pays`, the enemy uses it for real instead: it pays its MP, HP and part of the turn, as if it were its own (`cost` is then
 * ignored), and the mechanic only fires when it can.
 */
export interface Mechanic {
  when: MechanicCondition;
  cast?: string;
  use?: string;
  uses?: number;
  cost?: "free" | "bonus" | "action";
  pays?: boolean;
}

/** A D&D condition in battle, on the hero or an enemy. `prone`: attacks with disadvantage; melee attacks against it have advantage, ranged ones disadvantage; it stands up at the start of its turn. */
export type Condition = "prone";

/** What a hit may leave on its target: the condition, unless it makes the save (`save`, an id of `stats`) against `dc`. */
export interface ConditionHit {
  condition: Condition;
  save: SaveKey;
  dc: number;
}

/** One of the attacks an enemy makes (a wolf's Bite, a goblin's Scimitar). `name`: a key of `content.attacks` in the texts. */
export interface EnemyAttackOption {
  name: string;
  damage: Dice;
  damageType?: string;
  /** Its own bonus to hit (the attack's `bonus`, if missing). */
  bonus?: number;
  /** From afar (a shortbow): a prone target is harder to hit, not easier. */
  ranged?: boolean;
  /** A condition its hits may leave (the wolf's Bite: prone). */
  onHit?: ConditionHit;
}

/** What an enemy hits with: `count` attacks a turn, each one with this attack or one of `or`, at random. */
export interface EnemyAttack {
  bonus: number;
  damage: Dice;
  count: number;
  damageType?: string;
  /** A key of `content.attacks` in the texts: the log says what it hits with. */
  name?: string;
  /** Other attacks it may make instead (a goblin's Shortbow besides its Scimitar). */
  or?: readonly EnemyAttackOption[];
  /** From afar: a prone target is harder to hit, not easier. */
  ranged?: boolean;
  /** A condition its hits may leave (the wolf's Bite: prone). */
  onHit?: ConditionHit;
}

/** An enemy's fixed numbers. */
export interface EnemyStats extends Defenses {
  /** An id of `enemyTypes`: its defenses and traits are added to the enemy's own. */
  type?: string;
  hp: number;
  ac: number;
  /** Added to its initiative roll (the modifier of its `rules.statFor.initiative` score, if missing). */
  initiative?: number;
  /** `count`: how many it makes on each turn. */
  attack: EnemyAttack;
  /** Its scores, by id of `stats` (10 for one missing): their modifiers go on its saves. */
  stats?: Readonly<Record<string, number>>;
  /** Its bonus in some checks, by id of `checks` (a goblin's sneak: +6); the others use the check's stat. */
  checks?: Readonly<Record<string, number>>;
  /** Saves it is good at, as in D&D: proficiency from its challenge rating is added to them. */
  saves?: readonly SaveKey[];
  /** HP it recovers at the start of each of its turns. */
  regenerates?: number;
  /** Damage types that keep it from regenerating on its next turn. */
  stoppedBy?: readonly string[];
  /** Never sleeps: the `asleep` status doesn't work on it. */
  sleepless?: boolean;
  /** Its death ends the story and gives a title, and nobody stays in its room without beating it. */
  boss?: boolean;
  /** Ids of `skills` it knows, the first ones first: it uses each one as soon as it can. */
  skills?: readonly string[];
  /** Ids of `scenarios` where its areas' groups bring it; without it, every scenario of those areas. A group comes only where all of its enemies may. */
  scenarios?: readonly string[];
  /** What it does by itself when a condition holds, before the rest of its turn, without paying for it. */
  mechanics?: readonly Mechanic[];
  /** Ids of `spells` it casts at the hero, the first ones first, while it has the MP. */
  spells?: readonly string[];
  /** What it has to pay its spells with. */
  mp?: number;
  /** What the hero's save has to reach against its spells (spellDcBase + its attack bonus, if missing). */
  spellDc?: number;
  xpReward: number;
  goldReward: number;
  /** What it may leave when it falls. Each one is tried on its own. */
  drops?: readonly Drop[];
}

/** An item an enemy may leave. */
export interface Drop {
  item: string;
  /** From 0 to 1 (always). */
  chance: number;
}

/** Dice notation NdS+B. `count: 0` means a flat value (`bonus`). */
export interface Dice {
  count: number;
  sides: number;
  bonus: number;
}

/** What every item has, whatever it is. `type` says what else it has. */
interface ItemBase {
  id: string;
  type: string;
}

/** Drunk once. */
export interface Potion extends ItemBase {
  type: "potion";
  effect: { hp?: Dice; mp?: Dice };
}

export interface Weapon extends ItemBase {
  type: "weapon";
  /** The class that is trained with it: only its heroes find it or buy it (everyone, if missing). */
  class?: string;
  /** Rolled on every hit; the hero's bonuses are added to it. */
  damage: Dice;
  /** Added to attack and damage rolls. */
  bonus?: number;
  /** Lowest attack d20 that is a critical hit (default: CRIT_ROLL). */
  crit?: number;
  /** From afar (a bow): a prone enemy is harder to hit with it, not easier. */
  ranged?: boolean;
  /** Added to spell attacks and to the save against the hero's spells. */
  spellBonus?: number;
  /** An id of `damageTypes`; the extra damage of skills on its hits has it too. */
  damageType?: string;
}

/** Thrown at one enemy in battle, taking the action; it always lands. */
export interface Throwable extends ItemBase {
  type: "throwable";
  damage: Dice;
  /** An id of `damageTypes`. */
  damageType?: string;
}

export type Item = Potion | Weapon | Throwable;

/** What goes in the bag besides weapons: used up once. */
export type BagItem = Potion | Throwable;

export interface Spell {
  id: string;
  /** Class that knows it; without one, only the enemies that list it (in `spells` or a mechanic) know it. */
  class?: string;
  /** Hero level at which its class learns it (1 if missing). */
  level?: number;
  target: "enemy" | "enemies" | "self";
  /** MP. */
  cost: number;
  /** HP it costs too; it can't be cast with that much HP or less. */
  hp?: number;
  /** `attack`: d20 + bonus against AC. An stat: the enemy saves, for half of the damage. `none`: always works. */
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
  /** An id of `damageTypes`, for spells with `power`. */
  damageType?: string;
  /** Puts on the enemies that fail their save instead of doing damage (needs a save `roll`). `sleepless` ones are immune to `asleep`. */
  status?: Status;
  /** For a `reaction` spell: raised by itself when it turns a hit into a miss, adding this AC until the hero's next turn. */
  shield?: { ac: number };
  /** These enemies join the battle (with `target: "self"`). They act from the next round. Only for enemies. */
  summon?: readonly string[];
}

/** What a spell can leave on an enemy. `asleep`: loses its turns until it saves (wisdom) or is hurt. */
export type Status = "asleep";

/** What heroes and enemies can do besides attacking and casting: a class learns it at a level, an enemy lists it in its `skills`. */
export interface Skill {
  id: string;
  /** Class that learns it; without one, only the enemies that list it know it. */
  class?: string;
  /** Hero level at which its class learns it (1 if missing). */
  level?: number;
  /** `self` if missing. */
  target?: "enemy" | "self";
  /** What it takes from the turn. `action`: instead of attacking. `passive` and `reaction` work by themselves; nobody picks them. */
  cost: "action" | "bonus" | "free" | "passive" | "reaction";
  /** Times it can be used in one battle (no limit, if missing). */
  uses?: number;
  /** HP it costs; it can't be used with that much HP or less. */
  hp?: number;
  /** Only at this share of the user's HP or less (always, if missing). */
  below?: number;
  /** What it does: one or more building blocks. */
  effects: readonly SkillEffect[];
}

/** When extra damage lands: on the marked enemy, if the attack had advantage, or on an enemy already wounded. */
export type DamageCondition = "marked" | "advantage" | "wounded";

/** The building blocks of a skill (games/README.md shows each one). The first five are used by the player; `summon` only by enemies. */
export type SkillEffect =
  /** These enemies join the battle. They act from the next round. Only for enemies. */
  | { do: "summon"; enemies: readonly string[] }
  /** Heals the hero; `perLevel` is added to the roll for every level of the hero. */
  | { do: "heal"; dice: Dice; perLevel?: number }
  /** More actions this turn. */
  | { do: "extraActions"; count: number }
  /** Marks one enemy, for the extra damage with the `marked` condition. */
  | { do: "markEnemy" }
  /** A check to hide: enemies attack with disadvantage and the hero's next attack has advantage. */
  | { do: "conceal"; check: string }
  /** Advantage on the next attack of this turn. */
  | { do: "aim" }
  /** Passive: attacks are critical hits from this d20 on. */
  | { do: "critFrom"; roll: number }
  /** Passive: attacks in one attack action. */
  | { do: "attacks"; count: number }
  /** Passive: extra damage on a weapon hit. `oncePerTurn` ones share one use per turn; one more die every `moreDieEvery` levels. */
  | { do: "extraDamage"; dice: Dice; when: DamageCondition; oncePerTurn?: boolean; moreDieEvery?: number }
  /** Passive: an enemy that hits the hero has disadvantage on the rest of its attacks that turn. */
  | { do: "guardAfterHit" }
  /** Passive: a lower d20 counts as this in the checks the hero's class is best at. */
  | { do: "minimumRoll"; roll: number }
  /** Reaction, by itself: the hero takes this share of a hit. */
  | { do: "softenHit"; takes: number }
  /** Knocks the enemy down (D&D 2024's Shove): it saves with the best of `saves` against 8 + the modifier of `stat` + proficiency. */
  | { do: "shove"; condition: Condition; stat: string; saves: readonly SaveKey[] };

/** What lasts beyond one move in the current battle. */
export interface BattleEffects {
  used: Partial<Record<string, number>>;
  /** Until the hero attacks: enemies attack with disadvantage, and the hero's next attack has advantage. */
  hidden: boolean;
  /** Aimed: the hero's next attack this turn has advantage. */
  aiming: boolean;
  /** Position of the marked enemy. */
  marked: number | null;
  /** Extra AC of the shield spell that is up until the hero's next turn (0: none). */
  shield: number;
  /** Enemies asleep, by position. */
  asleep: Readonly<Record<number, boolean>>;
  /** Enemies that won't regenerate on their next turn, by position (hurt by a type in their `stoppedBy`). */
  burned: Readonly<Record<number, boolean>>;
  /** How many times each enemy, by position, used each of its skills. */
  enemyUsed: Readonly<Record<number, Readonly<Record<string, number>>>>;
  /** The hero uses reactions (they can cost MP, so the player can turn them off). */
  reactions: boolean;
  /** What the hero's wisdom save has to reach to wake up from an enemy's sleep; 0: awake. */
  heroAsleep: number;
  /** Turns the hero has slept through. */
  sleptTurns: number;
  /** The round the battle is in; the first is 1. A round ends with the last one in the order. */
  round: number;
  /** The hero's conditions. */
  heroConditions: readonly Condition[];
  /** The enemies' conditions, by position. */
  conditions: Readonly<Record<number, readonly Condition[]>>;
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
}

/** Someone with a turn: the hero, or an enemy by position. */
export type Combatant = "hero" | number;

export interface Character {
  /** Player-chosen name (never translated). */
  name: string;
  /** Missing in games without races. */
  race?: string;
  /** Missing in games without genders. */
  gender?: string;
  /** The class's, with what the race adds. */
  stats: ClassStats;
  /** The equipped one. */
  weapon: Weapon;
  /** The other weapons in the bag, never two with the same id nor the equipped one. Newest last. */
  spareWeapons: Weapon[];
  inventory: BagItem[];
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
  room: string;
  /** Rooms the hero has been in, in the order they were found. The map shows them. */
  visited: string[];
  /** Where the hero wakes up after a defeat: the last room where they made camp, else the start room. */
  respawn: string;
  /** Rooms whose feature is already used up. */
  searched: string[];
  /** Battle log, oldest first, capped at LOG_LIMIT entries. */
  log: Message[];
}

export type Tone = "info" | "story" | "good" | "bad" | "warn" | "error";
