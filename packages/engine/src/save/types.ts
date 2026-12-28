import type { Character, Message } from "../types";

export type Obj = Record<string, unknown>;

export interface SaveFile {
  version: 5;
  character: Character;
  room: string;
  respawn: string;
  /** Missing in saves made before the map. */
  visited?: string[];
  /** Missing in saves made before room features. */
  searched?: string[];
  /** Missing in saves made before NPCs. */
  given?: readonly string[];
  log: Message[];
}
