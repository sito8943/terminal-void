import type { Character, Message } from "../types";

export type Obj = Record<string, unknown>;

export interface SaveFileV2 {
  version: 2;
  character: Character;
  log: Message[];
}
