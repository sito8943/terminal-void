// Save / load as JSON text. The engine only (de)serializes; the UI decides where to store it.
// Saves keep the character, the room and the battle log. Loading always lands in the explore phase.

import type { GameData } from "../game-data";
import type { GameState } from "../types";
import { guessVisited, isRoomKey } from "../world";
import { DND_VERSION, SAVE_VERSION } from "./constants";
import type { SaveFile } from "./types";
import { fromPythonSave, isNum, isObject, parseCharacter, parseLog, parseQuests, rescale, roomRef } from "./utils";

export function serialize(state: GameState): string {
  if (!state.character) throw new Error("Nothing to save: no character.");
  const save: SaveFile = { version: SAVE_VERSION, character: state.character, room: state.room, respawn: state.respawn, visited: state.visited, searched: state.searched, given: state.given ?? [], quests: state.quests, questsDone: state.questsDone, declined: state.declined, offer: state.offer, log: state.log };
  return JSON.stringify(save);
}

/** Parses a save (v5 to v1, or the Python midterm's game_data.json). Null if invalid. */
export function deserialize(game: GameData, text: string): GameState | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    // Null is the contract (the engine can't log): SaveManager reports a corrupt save and keeps a backup.
    return null;
  }
  if (!isObject(data)) return null;

  const { version } = data;
  const known = isNum(version) && Number.isInteger(version) && version >= 1 && version <= SAVE_VERSION;
  const old = !known || version < DND_VERSION;
  const loaded = known ? parseCharacter(game, data.character) : fromPythonSave(game, data);
  if (!loaded) return null;
  const character = known && old ? rescale(game, loaded) : loaded;
  const log = old ? [] : parseLog(game, data.log);
  // Before v4 there were no rooms; an unknown room (removed from the map) also starts over.
  const roomOf = (v: unknown): string => {
    const id = roomRef(game, v);
    return isRoomKey(game, id) ? id : game.startRoom;
  };
  const room = roomOf(data.room);
  const respawn = roomOf(data.respawn);
  const roomsIn = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.map((r) => roomRef(game, r)).filter((r): r is string => isRoomKey(game, r)))] : []);
  const npcsIn = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === "string" && Object.hasOwn(game.npcs ?? {}, id)))] : []);
  const given = npcsIn(data.given);
  const quests = parseQuests(game, data);
  if (!quests) return null;
  const loadedState = { character, phase: { kind: "explore" as const }, room, respawn, searched: roomsIn(data.searched), log, ...(given.length > 0 && { given }), ...quests };
  // The room the hero stands in always counts.
  const visited = Array.isArray(data.visited) ? [...new Set([...roomsIn(data.visited), room])] : guessVisited(game, loadedState);
  return { ...loadedState, visited };
}
