import type { AimTarget } from "../effects/types";
import type { GameState, Message } from "../types";

/**
 * `attack.target`, `cast.target` and `skill.target`: position in the battle's `enemies`; without it, the first one standing.
 * `cast.target` and `skill.target` can be `"hero"` too: the effects for an ally are for them (without it, when there is no effect for an enemy).
 * A spell that hits several times also takes a list, one target per hit; the last one repeats if the list is short.
 */
export type Action =
  /** Without `raceKey` or `genderKey`, the game's default ones (if it has any). */
  | { type: "newGame"; name: string; classKey: string; raceKey?: string; genderKey?: string }
  | { type: "move"; to: string }
  | { type: "fight" }
  | { type: "sneak" }
  /** Tries what there is in the room with `check`: its `check` or one of its `orChecks` (default: `check`). */
  | { type: "tryFeature"; check?: string }
  /** Talks to an NPC in the room. */
  | { type: "talk"; npc: string }
  /** Takes the quest just offered (`state.offer`), or says not now. */
  | { type: "acceptQuest" }
  | { type: "declineQuest" }
  /** Fights a hero made up for it, in a room with `spar`. */
  | { type: "spar" }
  | { type: "makeCamp" }
  | { type: "rest" }
  | { type: "breakCamp" }
  | { type: "attack"; target?: number }
  | { type: "cast"; spell: string; target?: AimTarget | number[] }
  | { type: "skill"; skill: string; target?: AimTarget }
  /** The first potion with this `id` (default: the first one). */
  | { type: "usePotion"; id?: string }
  /** Throws the first throwable with this id at the enemy at `target` (the first one standing, if missing). */
  | { type: "throwItem"; id: string; target?: number }
  | { type: "endTurn" }
  /** Turns the hero's automatic reactions on or off. */
  | { type: "toggleReactions" }
  | { type: "flee" }
  | { type: "useItem"; index: number }
  /** `id` of a weapon in the bag. */
  | { type: "equip"; id: string }
  | { type: "sell"; id: string }
  /** `key`: the id of an item on offer. */
  | { type: "buy"; key: string };

export interface StepResult {
  state: GameState;
  messages: Message[];
}
