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

/** The lowest and highest chance of a group, from 0 to 1, over the rooms where it can show up. */
export interface Chance {
  low: number;
  high: number;
}

/** Whether a group shows up in this room: it names no place, or the room or its scenario. The same as the engine. */
const placedIn = ({ scenarios = [], rooms = [] }: GroupData, room: string, scenario: string): boolean =>
  (scenarios.length === 0 && rooms.length === 0) || scenarios.includes(scenario) || rooms.includes(room);

/** Whether all its enemies may come to this scenario: each lists none, or lists this one. */
const comesTo = (data: GameTables, { enemies = [] }: GroupData, scenario: string): boolean =>
  enemies.every((enemy) => {
    const only = listOf(valueAt(data.enemies, [enemy, "scenarios"]));
    return only.length === 0 || only.includes(scenario);
  });

const fits = (level: number, { minLevel = 1, maxLevel = Infinity }: GroupData): boolean => level >= minLevel && level <= maxLevel;

/**
 * For a hero of this level, the chance of each group of the area. As in the game, each room rolls only over the groups
 * that can show up there, so groups in different places don't share their chances. `null`: it shows up nowhere.
 * An area with no rooms yet rolls over all of its groups.
 */
export function chancesAt(data: GameTables, area: string, groups: readonly GroupData[], level: number): (Chance | null)[] {
  const rooms = scenariosIn(data, area).flatMap((scenario) => roomsIn(data, scenario).map((room) => ({ room, scenario })));
  const places = rooms.length > 0 ? rooms : [null];
  const found: (Chance | null)[] = groups.map(() => null);
  for (const place of places) {
    const here = groups.map((group) => fits(level, group) && (place === null || (placedIn(group, place.room, place.scenario) && comesTo(data, group, place.scenario))));
    const total = groups.reduce((sum, group, i) => sum + (here[i] ? (group.weight ?? 1) : 0), 0);
    groups.forEach((group, i) => {
      if (!here[i] || total === 0) return;
      const chance = (group.weight ?? 1) / total;
      const was = found[i];
      found[i] = was ? { low: Math.min(was.low, chance), high: Math.max(was.high, chance) } : { low: chance, high: chance };
    });
  }
  return found;
}

/** Groups that show up in the same place, in the order each place first comes in the file. */
export interface GroupsInPlace {
  scenarios: readonly string[];
  rooms: readonly string[];
  /** Where each one is in the file. */
  indexes: readonly number[];
}

const placeKey = ({ scenarios = [], rooms = [] }: GroupData): string => JSON.stringify([scenarios.toSorted(), rooms.toSorted()]);

/** The groups of an area together by where they show up; the order they have in the file doesn't change. */
export function groupsByPlace(groups: readonly GroupData[]): GroupsInPlace[] {
  return [...Map.groupBy(groups.map((group, index) => ({ group, index })), ({ group }) => placeKey(group)).values()].map((all) => {
    const { scenarios = [], rooms = [] } = all[0]?.group ?? {};
    return { scenarios, rooms, indexes: all.map(({ index }) => index) };
  });
}

export const scenariosIn = (data: GameTables, area: string): string[] => idsOf(data.scenarios).filter((id) => valueAt(data.scenarios, [id, "area"]) === area);
export const roomsIn = (data: GameTables, scenario: string): string[] => idsOf(data.rooms).filter((id) => valueAt(data.rooms, [id, "scenario"]) === scenario);
