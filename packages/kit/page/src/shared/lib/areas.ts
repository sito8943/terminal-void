import { dataEdit, idsOf, listOf, tableOf, valueAt } from "./data";
import type { Edit, GameTables, GroupData } from "./types";

/** The enemies that show up together in an area, as the file has them. */
export const enemyGroupsOf = (data: GameTables, area: string): readonly GroupData[] => listOf(valueAt(data.areas, [area, "groups"])).map((group) => tableOf(group) as GroupData);
export const setGroups = (data: GameTables, area: string, groups: readonly GroupData[]): Edit[] => [dataEdit(data, "areas", [area, "groups"], groups)];

/** `null` takes out what the group says, so it is as if it was never written. */
export function groupWith(group: GroupData, key: "minLevel" | "maxLevel" | "weight", value: number | null): GroupData {
  const { [key]: _, ...others } = group;
  return value === null ? others : { ...group, [key]: value };
}

/** The group showing up only in these scenarios and rooms; with none, in all of its area. */
export function groupIn(group: GroupData, scenarios: readonly string[], rooms: readonly string[]): GroupData {
  const { scenarios: _, rooms: __, ...others } = group;
  return { ...others, ...(scenarios.length > 0 ? { scenarios } : {}), ...(rooms.length > 0 ? { rooms } : {}) };
}

/** For a hero of this level, the chance of each group from 0 to 1. `null`: it doesn't show up. */
export function chancesAt(groups: readonly GroupData[], level: number): (number | null)[] {
  const weights = groups.map(({ minLevel = 1, maxLevel = Infinity, weight = 1 }) => (level >= minLevel && level <= maxLevel ? weight : null));
  const total = weights.reduce<number>((sum, weight) => sum + (weight ?? 0), 0);
  return weights.map((weight) => (weight === null || total === 0 ? null : weight / total));
}

export const scenariosIn = (data: GameTables, area: string): string[] => idsOf(data.scenarios).filter((id) => valueAt(data.scenarios, [id, "area"]) === area);
export const roomsIn = (data: GameTables, scenario: string): string[] => idsOf(data.rooms).filter((id) => valueAt(data.rooms, [id, "scenario"]) === scenario);
