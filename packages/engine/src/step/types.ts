import type { ClassKey, ItemKey, RoomKey, SpellKey, WeaponKey } from "../data";
import type { GameState, Message } from "../types";

/** `attack.target` and `cast.target`: position in the battle's `enemies`; without it, the first one standing. */
export type Action =
  | { type: "newGame"; name: string; classKey: ClassKey }
  | { type: "move"; to: RoomKey }
  | { type: "makeCamp" }
  | { type: "rest" }
  | { type: "breakCamp" }
  | { type: "attack"; target?: number }
  | { type: "cast"; spell: SpellKey; target?: number }
  | { type: "usePotion" }
  | { type: "flee" }
  | { type: "useItem"; index: number }
  | { type: "buy"; kind: "item"; key: ItemKey }
  | { type: "buy"; kind: "weapon"; key: WeaponKey };

export interface StepResult {
  state: GameState;
  messages: Message[];
}
