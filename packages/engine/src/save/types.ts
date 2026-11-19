import type { Character } from "../types";

export type Obj = Record<string, unknown>;

export interface SaveFileV1 {
  version: 1;
  character: Character;
  log: string[];
}
