import { entryOf, lookup, type GameData, type GroupData } from "../game-data";
import { msg, ref } from "../messages";
import type { Character, Message } from "../types";

export const isRoomKey = (game: GameData, v: unknown): v is string => typeof v === "string" && entryOf(game.rooms, v) !== undefined;

export const areaOf = (game: GameData, room: string): string =>
  lookup(game, "scenarios", lookup(game, "rooms", room).scenario).area;

/** Who can show up in this room for a hero of this level. */
export const groupsIn = (game: GameData, room: string, level: number): GroupData[] =>
  lookup(game, "areas", areaOf(game, room)).groups.filter(({ minLevel = 1, maxLevel = Infinity }) => level >= minLevel && level <= maxLevel);

/** The boss waiting in this room, or null if there is none or the hero already defeated it. */
export function bossIn(game: GameData, room: string, c: Character): string | null {
  const boss = lookup(game, "rooms", room).boss;
  return boss && !c.defeatedEnemies.includes(boss) ? boss : null;
}

/** The boss waiting right behind one of this room's exits. */
export const bossNear = (game: GameData, room: string, c: Character): string | null =>
  lookup(game, "rooms", room).exits.map((to) => bossIn(game, to, c)).find((boss) => boss !== null) ?? null;

/** Story lines for walking from `from` into `to`: a heading per new area/scenario, then the room. */
export function arrival(game: GameData, from: string, to: string): Message[] {
  const out: Message[] = [];
  const scenario = lookup(game, "rooms", to).scenario;
  if (areaOf(game, to) !== areaOf(game, from)) out.push(msg("move.area", { area: ref("area", areaOf(game, to)) }, "story"));
  if (scenario !== lookup(game, "rooms", from).scenario) out.push(msg("move.scenario", { scenario: ref("scenario", scenario) }, "story"));
  out.push(msg("move.room", { room: ref("room", to) }, "story"));
  return out;
}
