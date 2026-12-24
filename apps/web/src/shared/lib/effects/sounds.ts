import type { Note, SoundKey } from "@terminal-void/look";
import type { SoundEventMap } from "sito-sound-provider";
import { LOOK } from "@/shared/lib/game";
import { STANDARD_SOUNDS } from "./constants";
import type { ToneSound } from "./types";

/** The standard sounds with the game's notes in place of some. Each one stays on its volume channel. */
export function withOverrides(
  sounds: Record<SoundKey, ToneSound>,
  overrides: Partial<Record<SoundKey, readonly Note[]>> = {},
): Record<SoundKey, ToneSound> {
  const result = { ...sounds };
  for (const [key, notes] of Object.entries(overrides) as [SoundKey, readonly Note[] | undefined][]) {
    if (notes) result[key] = { ...sounds[key], tones: [...notes] };
  }
  return result;
}

export const SOUNDS: SoundEventMap<SoundKey> = withOverrides(STANDARD_SOUNDS, LOOK.sounds);
