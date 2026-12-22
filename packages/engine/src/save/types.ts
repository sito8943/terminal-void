import type { RoomKey } from "../data";
import type { Character, Message } from "../types";

export type Obj = Record<string, unknown>;

export interface SaveFile {
  version: 4;
  character: Character;
  room: RoomKey;
  respawn: RoomKey;
  /** Missing in saves made before chests and inscriptions. */
  searched?: RoomKey[];
  log: Message[];
}
