import { AREAS, ROOM_KEYS, ROOMS, SCENARIOS, type AreaKey, type EnemyKey, type RoomKey } from "../data";
import { msg, ref } from "../messages";
import type { Message } from "../types";

export const isRoomKey = (v: unknown): v is RoomKey => (ROOM_KEYS as readonly unknown[]).includes(v);

export const areaOf = (room: RoomKey): AreaKey => SCENARIOS[ROOMS[room].scenario].area;

/** Enemies that can show up in this room (its area's pool). */
export const enemyPool = (room: RoomKey): readonly EnemyKey[] => AREAS[areaOf(room)].enemies;

/** Story lines for walking from `from` into `to`: a heading per new area/scenario, then the room. */
export function arrival(from: RoomKey, to: RoomKey): Message[] {
  const out: Message[] = [];
  const scenario = ROOMS[to].scenario;
  if (areaOf(to) !== areaOf(from)) out.push(msg("move.area", { area: ref("area", areaOf(to)) }, "story"));
  if (scenario !== ROOMS[from].scenario) out.push(msg("move.scenario", { scenario: ref("scenario", scenario) }, "story"));
  out.push(msg("move.room", { room: ref("room", to) }, "story"));
  return out;
}
