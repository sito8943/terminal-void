// Conditions (Poisoned, Prone…): the game's own, or the two a game without the table has, and what uses each one.

import { dataEdit, idsOf, listOf, tableOf, textsOf } from "./data";
import type { ConditionData, Edit, EnemyData, GameTables } from "./types";

/** What a game without data/conditions.json has (the engine's BUILT_IN_CONDITIONS). */
export const BUILT_IN_CONDITIONS: Readonly<Record<string, ConditionData>> = {
  prone: { attacksAgainst: { melee: "advantage", ranged: "disadvantage" }, ownAttacks: "disadvantage", ends: ["ownTurn"] },
  paralyzed: { attacksAgainst: "advantage", saves: { str: "fail", dex: "fail" }, skipsTurn: true, meleeCrits: true, ends: ["save"] },
};

/** The game's conditions, or the built-in two while it has none of its own. */
export const conditionsIn = (data: GameTables): string[] => {
  const own = idsOf(data.conditions);
  return own.length > 0 ? own : Object.keys(BUILT_IN_CONDITIONS);
};

export const conditionAt = (data: GameTables, id: string): ConditionData => tableOf(tableOf(data.conditions)[id]);

/** The tables whose rows never get some conditions. */
export const IMMUNE_TABLES = ["races", "enemies"] as const;
type Immune = (typeof IMMUNE_TABLES)[number];

const rowOf = (data: GameTables, table: string, id: string): Readonly<Record<string, unknown>> => tableOf(tableOf(data[table])[id]);
const immunitiesOf = (data: GameTables, table: Immune, id: string): readonly string[] => textsOf(rowOf(data, table, id).conditionImmunities);

/** The conditions an enemy's attacks leave: its own and those of its `or`. */
const ridersOf = ({ attack }: EnemyData): (string | undefined)[] => [attack?.onHit?.condition, ...(attack?.or ?? []).map((one) => one.onHit?.condition)];

/** The skills whose shove leaves it. */
export const shovesWith = (data: GameTables, id: string): string[] =>
  idsOf(data.skills).filter((skill) => listOf(rowOf(data, "skills", skill).effects).some((block) => tableOf(block).do === "shove" && tableOf(block).condition === id));

/** What uses a condition: enemies (their attacks, what they never get), skills (a shove), races (what they never get). */
export interface ConditionUsers {
  enemies: string[];
  skills: string[];
  races: string[];
}

export function usersOfCondition(data: GameTables, id: string): ConditionUsers {
  const immune = (table: Immune) => idsOf(data[table]).filter((one) => immunitiesOf(data, table, one).includes(id));
  return {
    enemies: idsOf(data.enemies).filter((enemy) => ridersOf(rowOf(data, "enemies", enemy) as EnemyData).includes(id) || immunitiesOf(data, "enemies", enemy).includes(id)),
    skills: shovesWith(data, id),
    races: immune("races"),
  };
}

/** Takes it out of what uses it: attacks stop leaving it, and nothing is immune to it. Shoves need one, so they block it instead. */
export function withoutCondition(data: GameTables, id: string): Edit[] {
  const immunities = IMMUNE_TABLES.flatMap((table) =>
    idsOf(data[table]).flatMap((one) => {
      const list = immunitiesOf(data, table, one);
      if (!list.includes(id)) return [];
      const left = list.filter((condition) => condition !== id);
      return [dataEdit(data, table, [one, "conditionImmunities"], left.length > 0 ? left : null)];
    }),
  );
  const riders = idsOf(data.enemies).flatMap((enemy) => {
    const { attack } = rowOf(data, "enemies", enemy) as EnemyData;
    const own = attack?.onHit?.condition === id ? [dataEdit(data, "enemies", [enemy, "attack", "onHit"], null)] : [];
    const or = attack?.or ?? [];
    const others = or.some((one) => one.onHit?.condition === id) ? [dataEdit(data, "enemies", [enemy, "attack", "or"], or.map(({ onHit, ...one }) => (onHit?.condition === id ? one : { ...one, onHit })))] : [];
    return [...own, ...others];
  });
  return [...immunities, ...riders];
}
