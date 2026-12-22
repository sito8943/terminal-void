import { AREAS, GROUP_LEVEL_SHARE, ROOM_KEYS, ROOMS, SCENARIOS, type AreaKey, type EnemyKey, type RoomKey } from "../data";
import { msg, ref } from "../messages";
import type { Character, Message } from "../types";

export const isRoomKey = (v: unknown): v is RoomKey => (ROOM_KEYS as readonly unknown[]).includes(v);

export const areaOf = (room: RoomKey): AreaKey => SCENARIOS[ROOMS[room].scenario].area;

/** Every set of `size` enemies that can show up in this room for a hero of this level. */
export function enemySets(room: RoomKey, size: number, level: number): (readonly EnemyKey[])[] {
  const { enemies, groups } = AREAS[areaOf(room)];
  if (size === 1) return enemies.map((key) => [key]);
  return groups.filter((g) => g.enemies.length === size && level >= (g.minLevel ?? 1)).map((g) => g.enemies);
}

/** Level of the enemies in this room: the hero's for one alone, lower for a group. */
export function enemyLevel(room: RoomKey, size: number, level: number): number {
  if (size === 1) return level;
  return Math.max(1, Math.floor(level * GROUP_LEVEL_SHARE) - (AREAS[areaOf(room)].groupsBelow ?? 0));
}

/** The boss waiting in this room, or null if there is none or the hero already defeated it. */
export function bossIn(room: RoomKey, c: Character): EnemyKey | null {
  const boss = ROOMS[room].boss;
  return boss && !c.defeatedEnemies.includes(boss) ? boss : null;
}

/** The boss waiting right behind one of this room's exits. */
export const bossNear = (room: RoomKey, c: Character): EnemyKey | null =>
  ROOMS[room].exits.map((to) => bossIn(to, c)).find((boss) => boss !== null) ?? null;

/** Story lines for walking from `from` into `to`: a heading per new area/scenario, then the room. */
export function arrival(from: RoomKey, to: RoomKey): Message[] {
  const out: Message[] = [];
  const scenario = ROOMS[to].scenario;
  if (areaOf(to) !== areaOf(from)) out.push(msg("move.area", { area: ref("area", areaOf(to)) }, "story"));
  if (scenario !== ROOMS[from].scenario) out.push(msg("move.scenario", { scenario: ref("scenario", scenario) }, "story"));
  out.push(msg("move.room", { room: ref("room", to) }, "story"));
  return out;
}
