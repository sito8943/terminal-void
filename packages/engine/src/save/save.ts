// Save / load as JSON text. The engine only (de)serializes; the UI decides where to store it.
// Saves keep the character, the room and the battle log. Loading always lands in the explore phase.

import { START_ROOM } from "../data";
import type { GameState } from "../types";
import { isRoomKey } from "../world";
import { SAVE_VERSION } from "./constants";
import type { SaveFile } from "./types";
import { fromPythonSave, isObject, parseCharacter, parseLog } from "./utils";

export function serialize(state: GameState): string {
  if (!state.character) throw new Error("Nothing to save: no character.");
  const save: SaveFile = { version: SAVE_VERSION, character: state.character, room: state.room, respawn: state.respawn, searched: state.searched, log: state.log };
  return JSON.stringify(save);
}

/** Parses a save (v4, v3, v2, v1 or the Python midterm's game_data.json). Null if invalid. */
export function deserialize(text: string): GameState | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data)) return null;

  const character =
    [1, 2, 3, SAVE_VERSION].includes(data.version as number)
      ? parseCharacter(data.character)
      : fromPythonSave(data);
  if (!character) return null;

  // v1 logs were English strings: dropped. v2+ logs are messages (older ones lack dice params).
  const log = data.version === 1 ? [] : parseLog(data.log);
  // Before v4 there were no rooms; an unknown room (removed from the map) also starts over.
  const room = isRoomKey(data.room) ? data.room : START_ROOM;
  const respawn = isRoomKey(data.respawn) ? data.respawn : START_ROOM;
  const searched = Array.isArray(data.searched) ? [...new Set(data.searched.filter(isRoomKey))] : [];
  return { character, phase: { kind: "explore" }, room, respawn, searched, log };
}
