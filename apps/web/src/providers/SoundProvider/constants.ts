import type { AudioChannelDefinition } from "sito-sound-provider";

export const STORAGE_PREFIX = "terminal-void";

/** No music yet. */
export const CHANNELS: AudioChannelDefinition[] = [
  { id: "master", kind: "master", defaultVolume: 80 },
  { id: "sfx", kind: "sfx" },
  { id: "ui", kind: "custom" },
];
