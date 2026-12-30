import type { AudioChannelDefinition } from "sito-sound-provider";
import { STORAGE_KEYS } from "@/shared/lib/game";

export const STORAGE_PREFIX = STORAGE_KEYS.sound;

/** `music`: the looping songs of the screens (`SongManager`); they are files, so only its volume is kept here. */
export const CHANNELS: AudioChannelDefinition[] = [
  { id: "master", kind: "master", defaultVolume: 80 },
  { id: "sfx", kind: "sfx" },
  { id: "ui", kind: "custom" },
  { id: "music", kind: "custom", defaultVolume: 60 },
];
