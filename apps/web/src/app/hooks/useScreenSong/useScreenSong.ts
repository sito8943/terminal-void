import { useEffect, useState } from "react";
import { LOOK } from "@/shared/lib/game";
import { SongManager } from "@/shared/lib/managers";
import type { Screen } from "@/shared/lib/screens";
import { useSound, volumeOf } from "@/shared/providers";
import { songFor } from "./utils";

/** Loops the song of the screen. It goes on across screens with the same song; fights, and screens with none, are silent. */
export function useScreenSong(screen: Screen, fighting: boolean): void {
  const { soundEnabled, channels } = useSound();
  const [player] = useState(() => new SongManager());
  const src = soundEnabled && !fighting ? songFor(screen, LOOK) : undefined;
  const volume = (volumeOf(channels, "master") * volumeOf(channels, "music")) / 10_000;

  useEffect(() => player.play(src, volume), [player, src, volume]);
  useEffect(() => () => player.stop(), [player]);
}
