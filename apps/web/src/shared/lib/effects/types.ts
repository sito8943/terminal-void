import type { Ref } from "@terminal-void/engine";
import type { Element, SoundKey } from "@terminal-void/look";
import type { ToneDefinition } from "sito-sound-provider";

export type { Element, SoundKey };

/** A sound as the web plays it: notes on a volume channel. */
export interface ToneSound {
  type: "tone";
  channelId: string;
  tones: ToneDefinition[];
}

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
