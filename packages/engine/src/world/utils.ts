import { entryOf, lookup, type Direction, type GameData, type GroupData } from "../game-data";
import { msg, ref } from "../messages";
import type { Character, GameState, Message } from "../types";

export const isRoomKey = (game: GameData, v: unknown): v is string => typeof v === "string" && entryOf(game.rooms, v) !== undefined;

/** The scenario a room belongs to. */
export const scenarioOf = (game: GameData, room: string): string => lookup(game, "rooms", room).scenario;

export const areaOf = (game: GameData, room: string): string =>
  lookup(game, "scenarios", lookup(game, "rooms", room).scenario).area;

/** Whether this enemy may show up in this scenario: it lists none, or lists this one. */
const comesTo = (game: GameData, enemy: string, scenario: string): boolean => {
  const only = lookup(game, "enemies", enemy).scenarios;
  return only === undefined || only.length === 0 || only.includes(scenario);
};

/** Whether a group shows up in this room: it names no place, or the room or its scenario. */
const placedIn = ({ scenarios = [], rooms = [] }: GroupData, room: string, scenario: string): boolean =>
  (scenarios.length === 0 && rooms.length === 0) || scenarios.includes(scenario) || rooms.includes(room);

/** Who can show up in this room for a hero of this level: the groups of its area placed there whose enemies may all come to its scenario. */
export function groupsIn(game: GameData, room: string, level: number): GroupData[] {
  const { scenario } = lookup(game, "rooms", room);
  return lookup(game, "areas", areaOf(game, room)).groups.filter(
    (group) => level >= (group.minLevel ?? 1) && level <= (group.maxLevel ?? Infinity) && placedIn(group, room, scenario) && group.enemies.every((enemy) => comesTo(game, enemy, scenario)),
  );
}

/** The way the exit of `from` to `to` goes, seen from `from`; undefined for an exit without one. */
export function directionOf(game: GameData, from: string, to: string): Direction | undefined {
  const { exits, directions } = lookup(game, "rooms", from);
  return directions && exits.includes(to) ? entryOf(directions, to) : undefined;
}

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

/** The shortest way from the start room to this one, both included. */
export function pathTo(game: GameData, room: string): string[] {
  const before = new Map<string, string | null>([[game.startRoom, null]]);
  // A Map can grow while it is read: this goes through the rooms from near to far.
  for (const [at] of before) {
    for (const to of lookup(game, "rooms", at).exits) if (!before.has(to)) before.set(to, at);
  }
  const path: string[] = [];
  for (let at: string | null | undefined = room; at; at = before.get(at)) path.unshift(at);
  return path;
}

/** For heroes from before visited rooms were kept: at least the way to every room they left a trace in. */
export function guessVisited(game: GameData, { character, room, respawn, searched }: Omit<GameState, "visited">): string[] {
  const beaten = Object.keys(game.rooms).filter((key) => {
    const { boss } = lookup(game, "rooms", key);
    return boss !== undefined && character?.defeatedEnemies.includes(boss);
  });
  return [...new Set([room, respawn, ...searched, ...beaten].flatMap((key) => pathTo(game, key)))];
}
