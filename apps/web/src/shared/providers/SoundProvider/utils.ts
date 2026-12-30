import type { AudioChannelState } from "sito-sound-provider";
import type { VolumeChannel } from "@/shared/lib/settings";

/** Volume of a channel, 0 to 100. */
export const volumeOf = (channels: readonly AudioChannelState[], id: VolumeChannel | "master"): number =>
  channels.find((channel) => channel.id === id)?.volume ?? 100;
