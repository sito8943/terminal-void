// What the studio imports from the D&D SRD 5.2.1: rows in this engine's format, with their English texts (`scripts/srd.ts` writes
// the pack from 5e-database).
import conditions from "./pack/conditions.json";
import damageTypes from "./pack/damageTypes.json";
import enemies from "./pack/enemies.json";
import enemyTypes from "./pack/enemyTypes.json";
import items from "./pack/items.json";
import skills from "./pack/skills.json";
import spells from "./pack/spells.json";
import classes from "./pack/classes.json";
import races from "./pack/races.json";
import stats from "./pack/stats.json";
import type { Entry, Pack } from "./types";

export { importOf, needKey, type Have, type Import, type Picked } from "./picks";
export type { AttackText, Entry, Need, Pack, SrdTable, Tags } from "./types";

/** The sentence the SRD's licence asks for, once in the game's credits. */
export const ATTRIBUTION =
  "This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.";

const entries = (rows: unknown): readonly Entry[] => rows as readonly Entry[];

export const PACK: Pack = {
  stats: entries(stats),
  damageTypes: entries(damageTypes),
  enemyTypes: entries(enemyTypes),
  conditions: entries(conditions),
  items: entries(items),
  enemies: entries(enemies),
  skills: entries(skills),
  spells: entries(spells),
  classes: entries(classes),
  races: entries(races),
};
