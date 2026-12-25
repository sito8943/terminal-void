/** What a save is rolled with: an id of `stats`. */
export type SaveKey = string;

/** A row of `stats` (Strength, Dexterity…): only its id and its texts for now. */
export type StatData = Readonly<Record<string, never>>;

/** The scores of a hero's class or an enemy, and the saves it is good at. */
export interface Scores {
  /** By id of `stats` (10 for one missing). On a hero, with what the race adds. */
  stats?: Readonly<Record<string, number>>;
  /** Saves it is good at, as in D&D: proficiency (a hero's by level, an enemy's by challenge rating) is added to them (none, if missing). */
  saves?: readonly SaveKey[];
}
