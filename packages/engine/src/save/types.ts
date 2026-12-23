import type { Character, Message } from "../types";

export type Obj = Record<string, unknown>;

export interface SaveFile {
  version: 5;
  character: Character;
  room: string;
  respawn: string;
  /** Missing in saves made before chests and inscriptions. */
  searched?: string[];
  log: Message[];
}
