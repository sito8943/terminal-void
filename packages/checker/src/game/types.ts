/** A place that names a row of another table. */
export interface Reference {
  where: string;
  id: unknown;
}

/** Tables a game may leave out. */
export type OptionalTable = "stats" | "races" | "genders" | "damageTypes" | "enemyTypes" | "conditions" | "npcs" | "quests";
