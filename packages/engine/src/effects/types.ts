import type { Condition } from "../battle/types";
import type { DamagePart } from "../damage/types";
import type { Dice } from "../dice/types";
import type { Ref } from "../messages/types";
import type { SaveKey } from "../stats/types";

/** Dice that change with the level, by the level they come at (D&D's Bardic Inspiration: `{ "5": 1d8 }`). */
export type DiceByLevel = Readonly<Record<string, Dice>>;

/** When extra damage lands: on the marked enemy, if the attack had advantage, or on an enemy already wounded. */
export type DamageCondition = "marked" | "advantage" | "wounded";

/** A hit sent back: the attacker saves against 8 + the modifier of `dcStat` + proficiency, or takes these dice plus the modifier of `stat`, of the hit's damage type. */
export interface SendsBack {
  dice: Dice;
  byLevel?: DiceByLevel;
  stat?: string;
  save: SaveKey;
  dcStat: string;
  /** The skill that pays for it with one of its uses; without any left, nothing goes back. Missing: it is free. */
  spends?: string;
}

/**
 * Who an effect is for: its user; its user or an ally (only the user, until there is a party); one enemy or all of them, seen from its
 * user; or everyone in the battle, its user too.
 */
export type EffectTarget = "self" | "ally" | "enemy" | "enemies" | "all";

/** Who the player aims a skill or a spell at: themselves, or the enemy at that position in the battle. */
export type AimTarget = "hero" | number;

/**
 * When an effect happens: when its skill or spell is used, all the time, or after its user hits, misses, is hit, or brings an enemy
 * down; `turnEnd`: at the end of the turn of each enemy it is for, while its spell is kept up.
 */
export type EffectMoment = "use" | "always" | "hit" | "miss" | "hurt" | "kill" | "turnEnd";

/** What is always true of a kind of effect at one of its moments. */
export interface EffectRule {
  /** Who it can be for (its `to`); the first one, if it doesn't say. */
  to: readonly [EffectTarget, ...EffectTarget[]];
  /** Only skills, or only spells, can have it. */
  only?: "skill" | "spell";
  /** Enemies know how to use it (see `enemyCan` for the few fields they don't). */
  enemies?: boolean;
}

/**
 * Damage when it is used. How it can fail: with `roll: "attack"`, a d20 against their armor; with `save`, theirs, for half, or for
 * nothing with `onSave`; with neither, it always lands. `hits`: this many times, each at the enemy the player picks (not with a
 * `save`). `maxTargets`: this many enemies at most. `extraDamage`: more damage of other types with each hit. With `when: "turnEnd"`,
 * it hurts each enemy it is for at the end of their turn, while the hero keeps the spell up (D&D's Spirit Guardians).
 */
export interface Harm {
  do: "damage";
  when?: "use" | "turnEnd";
  to?: "enemy" | "enemies" | "all";
  dice?: Dice;
  byLevel?: DiceByLevel;
  perLevel?: number;
  stat?: string;
  damageType?: string;
  roll?: "attack";
  save?: SaveKey;
  dcStat?: string;
  onSave?: "none";
  hits?: number;
  maxTargets?: number;
  extraDamage?: readonly DamagePart[];
}

/**
 * More damage on a weapon hit, and with `spells` on the hits of spells that roll to attack too (D&D's Hex; heroes only). Of the hit's
 * damage type, unless it has its own. `if`: only then (D&D's Sneak Attack: advantage); `while`: only with this condition on the
 * attacker (D&D's Frenzy: raging). `oncePerTurn` ones share one use per turn. One more die every `moreDieEvery` levels.
 */
export interface HitDamage {
  do: "damage";
  when: "hit";
  to?: "enemy";
  dice?: Dice;
  byLevel?: DiceByLevel;
  perLevel?: number;
  stat?: string;
  damageType?: string;
  if?: DamageCondition;
  while?: Condition;
  oncePerTurn?: boolean;
  moreDieEvery?: number;
  spells?: boolean;
  /** Only on each hit of this spell, as part of its damage: `perLevel` and the modifier of `stat`, no dice (D&D's Agonizing Blast). */
  spell?: string;
}

/** A weapon attack that misses still does this damage, of the weapon's type (D&D's Graze: the modifier of `stat`). Nothing if it adds nothing. */
export interface MissDamage {
  do: "damage";
  when: "miss";
  to?: "enemy";
  dice?: Dice;
  byLevel?: DiceByLevel;
  perLevel?: number;
  stat?: string;
}

/**
 * HP back: the dice, plus `perLevel` for every level, plus the modifier of `stat`. `upTo`: never above this share of the max HP (D&D's
 * Preserve Life: half). `points`: the skill's uses are HP, and it gives back what is missing while some are left (D&D's Lay on Hands).
 * `temporary`: as temporary HP (D&D's False Life). With `when: "kill"`, each time an enemy falls (D&D's Dark One's Blessing).
 */
export interface Healing {
  do: "heal";
  when?: "use" | "kill";
  to?: "self" | "ally";
  dice?: Dice;
  perLevel?: number;
  stat?: string;
  upTo?: number;
  points?: boolean;
  temporary?: boolean;
}

/** For each enemy the damage of the same skill or spell lands on, this `share` of the damage back (D&D's Vampiric Touch: half). */
export interface Drain {
  do: "heal";
  when: "hit";
  to?: "self";
  share: number;
}

/**
 * Leaves a condition. On an enemy, or all of them (`maxTargets`: this many at most): with `save`, unless they make it (with several,
 * the best one they have, as in D&D 2024's Shove), and the same save ends it (D&D's Sleep); with none, always. On oneself, with no
 * save (D&D's Rage): one that only betters its attacks until its next turn needs an attack left. With `when: "hit"`, on each enemy
 * the damage of the same skill or spell lands on (D&D's Guiding Bolt); one that saved from the damage doesn't get it.
 *
 * `becomes`: it is the first of two (D&D's Sleep: incapacitated, then asleep). At the start of its next turn its creature saves again:
 * it is free, or has that one instead, with no more saves. What ends the second one when hurt ends the first one too, and one that
 * never gets the second one gets none.
 */
export interface Inflict {
  do: "condition";
  when?: "use" | "hit";
  to?: "enemy" | "enemies" | "all" | "self";
  condition: Condition;
  becomes?: Condition;
  save?: SaveKey | readonly SaveKey[];
  dcStat?: string;
  maxTargets?: number;
}

/**
 * The enemy runs from who uses it, for a moment: it takes its reaction, and who it leaves behind strikes at it with a melee weapon, as
 * their own reaction (D&D's Dissonant Whispers). With `save`, unless it makes it. With `when: "hit"`, each enemy the damage of the
 * same skill or spell lands on; one that saved from the damage stays. One that can't move or react stays too.
 */
export interface RunAway {
  do: "runAway";
  when?: "use" | "hit";
  to?: "enemy" | "enemies";
  save?: SaveKey | readonly SaveKey[];
  dcStat?: string;
  maxTargets?: number;
}

/**
 * Marks an enemy: the hero's weapon hits on it do these dice more, of the hit's type unless it has its own `damageType`. `spells`: so
 * do the spells that roll to attack. In a spell, it lasts while the hero keeps the spell up (D&D's Hex and Hunter's Mark); in a
 * skill, until the enemy falls. Without dice, it is only for the damage with `if: "marked"`.
 */
export interface Mark {
  do: "mark";
  to?: "enemy";
  dice?: Dice;
  damageType?: string;
  spells?: boolean;
}

/**
 * A check to hide: enemies attack with disadvantage and the hero's next attack has advantage. `target`: a fixed difficulty in place
 * of the check's (D&D's Hide: 15). Each enemy looks for a hidden hero before it attacks: its spot check against the hero's roll.
 */
export interface Hide {
  do: "hide";
  check: string;
  target?: number;
}

/** Armor of the hero's own, `base` plus the modifiers of `stats`, when it is better than the class's (D&D's Unarmored Defense), and `ac` more on top of any (D&D's Defense). */
export interface OwnArmor {
  do: "armor";
  when?: "always";
  base?: number;
  stats?: readonly string[];
  ac?: number;
}

/**
 * In a `reaction` spell (D&D's Shield): raised by itself when it turns a hit into a miss, of a weapon or of a spell, it adds this armor
 * until the hero's next turn. `stops`: spells that do nothing to the hero while it is up (Magic Missile); it is raised against them too.
 */
export interface Shield {
  do: "armor";
  when: "hurt";
  ac: number;
  stops?: readonly string[];
}

/**
 * A reaction, by itself: the hero takes this share of a hit (`takes`, D&D's Uncanny Dodge), or these dice, plus `perLevel` for every
 * level and the modifier of `stat`, less of it (D&D's Deflect Attacks). `types`: only of these damage types or groups. `sendsBack`:
 * what the attacker risks when nothing of the hit is left.
 */
export interface LessDamage {
  do: "lessDamage";
  takes?: number;
  dice?: Dice;
  byLevel?: DiceByLevel;
  perLevel?: number;
  stat?: string;
  types?: readonly string[];
  sendsBack?: SendsBack;
}

/** For the hero's own rolls, one of the two: advantage on the next attack of this turn, or a die kept for the next attack or save that fails by little enough (D&D's Bardic Inspiration). */
export interface RollHelp {
  do: "roll";
  when?: "use";
  gives?: "advantage";
  dice?: Dice;
  byLevel?: DiceByLevel;
}

/**
 * Always, one of these: attacks are critical hits from this d20 on (`critFrom`); a lower d20 counts as this in the checks the hero's
 * class is best at (`atLeast`); advantage while another enemy of the battle stands and can act (`if: "pack"`; enemies only).
 */
export interface SteadyRoll {
  do: "roll";
  when: "always";
  critFrom?: number;
  atLeast?: number;
  gives?: "advantage";
  if?: "pack";
}

/**
 * Against an enemy that hits the hero, one of the two. With dice, a reaction: they come off its attack roll, when they could make it
 * miss, and not off a critical hit (D&D's Cutting Words). With `gives`, the rest of its attacks that turn have disadvantage.
 */
export interface RollHarm {
  do: "roll";
  when: "hurt";
  gives?: "disadvantage";
  dice?: Dice;
  byLevel?: DiceByLevel;
}

/**
 * More attacks this turn, on top of the action: with the weapon, or with `damage`, unarmed strikes of their own dice (D&D's
 * Martial Arts and Flurry of Blows), which come after the attacks of the action.
 */
export interface MoreAttacks {
  do: "moreAttacks";
  when?: "use";
  count: number;
  damage?: Dice;
  byLevel?: DiceByLevel;
  damageType?: string;
}

/** Attacks in each attack action (D&D's Extra Attack: 2). */
export interface AttacksPerAction {
  do: "moreAttacks";
  when: "always";
  perAction: number;
}

/** Once per turn (D&D's Horde Breaker): after a weapon attack, one more with the same weapon at another enemy standing. */
export interface SecondTarget {
  do: "moreAttacks";
  when: "hit";
}

/** More actions this turn (`count`); or with `spell`, the next spell this turn that would take the action takes the bonus action, though not with another spell that costs MP in the same turn (D&D's Quickened Spell). */
export interface MoreActions {
  do: "moreActions";
  count?: number;
  spell?: "bonus";
}

/**
 * The hero takes the armor and the attack of a beast, a row of `enemies` by the level it comes at, and casts nothing; used again,
 * they leave it for free. `perLevel`: temporary HP for every level (D&D's Wild Shape).
 */
export interface Shapeshift {
  do: "shapeshift";
  forms: Readonly<Record<string, string>>;
  perLevel?: number;
}

/** These enemies join the battle. They act from the next round. Only for enemies. */
export interface Summon {
  do: "summon";
  enemies: readonly string[];
}

/**
 * The building blocks of skills and spells (games/README.md shows each one): what it does (`do`), who it is for (`to`) and when it
 * happens (`when`). A `stat` is an id of the game's `stats`, or `main`: the main stat of the hero's class. A `dcStat` says what others
 * save against: 8 + its modifier + proficiency; without it, the save DC of its user's spells.
 */
export type Effect =
  | Harm | HitDamage | MissDamage
  | Healing | Drain
  | Inflict | RunAway | Mark | Hide
  | OwnArmor | Shield | LessDamage
  | RollHelp | SteadyRoll | RollHarm
  | MoreAttacks | AttacksPerAction | SecondTarget
  | MoreActions | Shapeshift | Summon;

export type EffectKind = Effect["do"];

/** The effects that work by themselves, by kind and moment ("kind.when"): what the rules look for in the skills somebody knows. */
export interface PassiveEffects {
  "damage.hit": HitDamage;
  "damage.miss": MissDamage;
  "heal.kill": Healing;
  "armor.always": OwnArmor;
  "armor.hurt": Shield;
  "lessDamage.hurt": LessDamage;
  "roll.always": SteadyRoll;
  "roll.hurt": RollHarm;
  "moreAttacks.always": AttacksPerAction;
  "moreAttacks.hit": SecondTarget;
}

/** Every form of an effect, by kind and moment ("kind.when"): the fields each one takes. */
export interface EffectForms extends PassiveEffects {
  "damage.use": Harm;
  "damage.turnEnd": Harm;
  "heal.use": Healing;
  "heal.hit": Drain;
  "condition.use": Inflict;
  "condition.hit": Inflict;
  "runAway.use": RunAway;
  "runAway.hit": RunAway;
  "mark.use": Mark;
  "hide.use": Hide;
  "roll.use": RollHelp;
  "moreAttacks.use": MoreAttacks;
  "moreActions.use": MoreActions;
  "shapeshift.use": Shapeshift;
  "summon.use": Summon;
}

/** A skill or a spell, as messages name it. */
export interface Source extends Ref {
  ref: "skill" | "spell";
}

/** Who uses a skill or a spell, as far as its numbers go: a hero, or an enemy with its caster level and scores. */
export interface EffectUser {
  level: number;
  modifier: (stat: string) => number;
}
