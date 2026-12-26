/** The tables of a game the SRD has things for. */
export type SrdTable = "stats" | "damageTypes" | "enemyTypes" | "items" | "enemies" | "skills" | "spells" | "classes" | "races";

/** Something an entry needs in the game: imported with it when the game doesn't have it. */
export interface Need {
  table: SrdTable;
  id: string;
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
  /** The names of its attacks, for `content.attacks`. */
  attacks?: Readonly<Record<string, string>>;
  needs: readonly Need[];
  /** What the SRD has that this engine can't do, said plainly. */
  cut: readonly string[];
  tags: Tags;
}

export type Pack = Readonly<Record<SrdTable, readonly Entry[]>>;
