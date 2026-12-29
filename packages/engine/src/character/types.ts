import type { CheckLevel } from "../checks/types";
import type { Condition } from "../battle/types";
import type { Defenses } from "../damage/types";
import type { BagItem, Weapon } from "../inventory/types";
import type { Scores } from "../stats/types";

/** What a class gives the hero. `id` names it (translated by the UI). */
export interface ClassStats extends Scores {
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
  /** The id of `stats` its weapon attacks, damage and spells use; it goes up at `rules.statIncreases`. */
  mainStat?: string;
  /** What its new heroes carry besides the starter weapon: item id → how many. */
  startingItems?: StartingItems;
  /** The checks it is good at, by id of `checks`: proficient adds the proficiency once, expert twice. */
  checks?: Readonly<Record<string, CheckLevel>>;
}

/** Item id → how many a new hero carries. Weapons go with the spare ones, the rest in the bag. */
export type StartingItems = Readonly<Record<string, number>>;

/** Whether the hero is a man, a woman or what the game has. It changes names and portraits, no numbers. */
export interface GenderData {
  id: string;
}

/** What a race adds to the class of the hero, and what damage types do to it. `id` names it. A game may have no races. */
export interface RaceStats extends Defenses {
  id: string;
  /** A subrace of this race (Wood Elf of Elf): the race's row with this one's on top. One level: the race has no `of`. */
  of?: string;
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
  /** The same for MP got back (potions, rest, places that give it), 0 or more: 0 is none (1 if missing). */
  mpRegen?: number;
  /** Share of its max HP the hero gets back at the start of each of their turns in battle: 0.05 is 5%, 1 HP at least. `healing` doesn't change it. */
  regeneratesHp?: number;
  /** The same for MP, for classes with spells (`mpRegen` doesn't change it). */
  regeneratesMp?: number;
  /** False: no hero can be of it (a race only enemies are). A subrace has its own: an unplayable race can have playable subraces. */
  playable?: boolean;
  /** Its heroes save against spells with advantage (D&D's Magic Resistance). */
  magicResistance?: boolean;
  /** Added to its heroes' saves against spells. */
  spellSaves?: number;
  /** Conditions its heroes never get (elves: paralyzed, as against a ghoul's Claws in the SRD). */
  conditionImmunities?: readonly Condition[];
  /** What its new heroes carry, on top of their class's: item id → how many. A subrace's go on top of its race's. */
  startingItems?: StartingItems;
  /** Its heroes' checks, on top of their class's: the best of the two counts. A subrace's go over its race's, by check. */
  checks?: Readonly<Record<string, CheckLevel>>;
}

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
