import type { Condition, ConditionHit } from "../battle/types";
import type { AttackSource, Defenses } from "../damage/types";
import type { Scores } from "../stats/types";

/** What an enemy and its kind can both have. */
interface EnemyTraits extends Defenses {
  /** Never sleeps: the `asleep` status doesn't work on it. */
  sleepless?: boolean;
  /** Share of the MP it started with that it gets back at the start of each of its turns: 0.05 is 5%, 1 at least (an enemy's own over its type's). */
  regeneratesMp?: number;
}

/** A kind of enemy (undead, beast…): the defenses and traits its enemies share, on top of their own. */
export interface EnemyType extends EnemyTraits {
  /** How much of any healing they get: 0.5 is half, -1 hurts them instead (1 if missing). */
  healing?: number;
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

/** What every attack of an enemy has. */
interface EnemyAttackBase extends AttackSource {
  /** A condition its hits may leave (the wolf's Bite: prone). */
  onHit?: ConditionHit;
}

/** One of the attacks an enemy makes (a wolf's Bite, a goblin's Scimitar). `name`: a key of `content.attacks` in the texts. */
export interface EnemyAttackOption extends EnemyAttackBase {
  name: string;
  /** Its own bonus to hit (the attack's `bonus`, if missing). */
  bonus?: number;
}

/** What an enemy hits with: `count` attacks a turn, each one with this attack or one of `or`, at random. */
export interface EnemyAttack extends EnemyAttackBase {
  bonus: number;
  count: number;
  /** A key of `content.attacks` in the texts: the log says what it hits with. */
  name?: string;
  /** Other attacks it may make instead (a goblin's Shortbow besides its Scimitar). */
  or?: readonly EnemyAttackOption[];
}

/** An enemy's fixed numbers. */
export interface EnemyStats extends EnemyTraits, Scores {
  /** An id of `enemyTypes`: its defenses and traits are added to the enemy's own. */
  type?: string;
  hp: number;
  ac: number;
  /** Added to its initiative roll (the modifier of its `rules.statFor.initiative` score, if missing). */
  initiative?: number;
  /** `count`: how many it makes on each turn. */
  attack: EnemyAttack;
  /** Its bonus in some checks, by id of `checks` (a goblin's sneak: +6); the others use the check's stat. */
  checks?: Readonly<Record<string, number>>;
  /** HP it recovers at the start of each of its turns. */
  regenerates?: number;
  /** Damage types that keep it from regenerating on its next turn. */
  stoppedBy?: readonly string[];
  /** It waits in a room (`boss` of the room): it always fights, nobody stays in its room without beating it, and its weapons are its loot. */
  boss?: boolean;
  /** The last boss: its death ends the story (the `boss.intro` and `boss.ending` texts) and gives the title. */
  final?: boolean;
  /** Conditions it never gets (a wraith is never knocked prone). */
  conditionImmunities?: readonly Condition[];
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

export interface Enemy extends EnemyStats {
  id: string;
  /** Tells apart enemies of the same type in a group (Goblin 1, Goblin 2). */
  number?: number;
  /** HP left; `hp` changes, `maxHp` doesn't. */
  maxHp: number;
  /** The MP it started with, the most it gets back (its row's `mp`, if missing: saves from before). */
  maxMp?: number;
  /** A hero made up for a sparring fight: it has no row in the game's `enemies`, and its `id` is not one. */
  hero?: SparHero;
}

/** Who a sparring opponent is. `name` comes from the game's dictionary; without it the UI says its race and class. */
export interface SparHero {
  name?: string;
  race?: string;
  class: string;
  gender?: string;
  level: number;
}
