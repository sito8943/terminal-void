import type { Character, Message } from "../types";

export type Obj = Record<string, unknown>;

export interface SaveFile {
  version: 3;
  character: Character;
  log: Message[];
}
