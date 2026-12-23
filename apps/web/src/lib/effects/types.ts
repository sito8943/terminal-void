import type { Ref } from "@terminal-void/engine";

/** What a spell is made of: decides its sound and its color. */
export type Element = "fire" | "cold" | "force" | "dark";

export type SoundKey =
  | "hit" | "crit" | "miss" | "hurt" | "heal" | "shield" | "fall" | "levelUp" | "treasure" | "boss" | "defeat"
  | "step" | "alert" | "fight" | "turn" | "flee" | "fleeFailed" | "coins" | "equip" | "save"
  | "type" | "move" | "select"
  | Element;

/** What moves on screen. `target`: the enemy it happens to. */
export type SceneEffect =
  | { kind: "strike"; target: Ref; critical: boolean; element?: Element }
  | { kind: "dodge"; target: Ref }
  | { kind: "fall"; target: Ref }
  | { kind: "hurt"; damage: number }
  | { kind: "glow"; color: "good" | "warn" | "story" }
  | { kind: "blackout" }
  | { kind: "powerOff" };

export interface GameEffect {
  sound: SoundKey;
  scene?: SceneEffect;
}
