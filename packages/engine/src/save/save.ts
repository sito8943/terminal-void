// Save / load as JSON text. The engine only (de)serializes; the UI decides where to store it.
// Saves keep the character, the room and the battle log. Loading always lands in the explore phase.

import { START_ROOM } from "../data";
import type { GameState } from "../types";
import { isRoomKey } from "../world";
import { DND_VERSION, SAVE_VERSION } from "./constants";
import type { SaveFile } from "./types";
import { fromPythonSave, isNum, isObject, parseCharacter, parseLog, rescale } from "./utils";

export function serialize(state: GameState): string {
  if (!state.character) throw new Error("Nothing to save: no character.");
  const save: SaveFile = { version: SAVE_VERSION, character: state.character, room: state.room, respawn: state.respawn, searched: state.searched, log: state.log };
  return JSON.stringify(save);
}

/** Parses a save (v5 to v1, or the Python midterm's game_data.json). Null if invalid. */
export function deserialize(text: string): GameState | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data)) return null;

  const { version } = data;
  const known = isNum(version) && Number.isInteger(version) && version >= 1 && version <= SAVE_VERSION;
  const old = !known || version < DND_VERSION;
  const loaded = known ? parseCharacter(data.character) : fromPythonSave(data);
  if (!loaded) return null;
  const character = known && old ? rescale(loaded) : loaded;
  const log = old ? [] : parseLog(data.log);
  // Before v4 there were no rooms; an unknown room (removed from the map) also starts over.
  const room = isRoomKey(data.room) ? data.room : START_ROOM;
  const respawn = isRoomKey(data.respawn) ? data.respawn : START_ROOM;
  const searched = Array.isArray(data.searched) ? [...new Set(data.searched.filter(isRoomKey))] : [];
  return { character, phase: { kind: "explore" }, room, respawn, searched, log };
}
