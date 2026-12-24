import type { AudioChannelDefinition } from "sito-sound-provider";
import { STORAGE_KEYS } from "@/shared/lib/game";

export const STORAGE_PREFIX = STORAGE_KEYS.sound;

/** No music yet. */
export const CHANNELS: AudioChannelDefinition[] = [
  { id: "master", kind: "master", defaultVolume: 80 },
  { id: "sfx", kind: "sfx" },
  { id: "ui", kind: "custom" },
];
