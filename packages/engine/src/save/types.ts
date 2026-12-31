import type { Character, GameState, Message } from "../types";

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
  /** Missing in saves made before quests, like the three below. */
  quests?: GameState["quests"];
  questsDone?: readonly string[];
  declined?: readonly string[];
  offer?: GameState["offer"];
  log: Message[];
}
