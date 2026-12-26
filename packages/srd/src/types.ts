/** The tables of a game the SRD has things for. */
/** An attack's name, and what its hits say: "{enemy} bites {target}: {damage} damage." */
export interface AttackText {
  name: string;
  used: string;
}

export type SrdTable = "stats" | "damageTypes" | "enemyTypes" | "conditions" | "items" | "enemies" | "skills" | "spells" | "classes" | "races";

/** Something an entry needs in the game: imported with it when the game doesn't have it. */
export interface Need {
  table: SrdTable;
  id: string;
  /** The entry can go without it (a condition its attack leaves, a damage type it resists): left out, the entry drops what names it. */
  optional?: true;
}

/** What the picker filters and sorts by. */
export interface Tags {
  /** Challenge rating (enemies). */
  cr?: number;
  /** Creature type (enemies), item kind (items). */
  type?: string;
  /** Spell level, or the level a class gets a skill at. */
  level?: number;
  classes?: readonly string[];
}

/** One thing of the SRD as this engine writes it: its row in `data/<table>.json` and its English text in `content.<table>`. */
export interface Entry {
  id: string;
  row: Readonly<Record<string, unknown>>;
  /** Its text: a name, or `{ name, description… }`. */
  text: string | Readonly<Record<string, string>>;
  /** The names of its attacks and the lines their hits say, for `content.attacks`. */
  attacks?: Readonly<Record<string, AttackText>>;
  needs: readonly Need[];
  /** What it sets in `game.json`, where the game says nothing yet: a class's starter weapon. */
  game?: readonly { path: readonly string[]; value: unknown }[];
  /** What it is, in a few English lines, for the picker. */
  brief: string;
  /** A picture of it on the web (dnd5eapi.co), only to show in the picker: it is never copied into the game. */
  picture?: string;
  /** What the SRD has that this engine can't do, said plainly. */
  cut: readonly string[];
  tags: Tags;
}

export type Pack = Readonly<Record<SrdTable, readonly Entry[]>>;
