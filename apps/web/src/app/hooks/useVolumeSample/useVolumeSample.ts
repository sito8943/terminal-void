import { useEffect, useRef } from "react";
import { useSound, volumeOf } from "@/shared/providers";
import { SAMPLE_DELAY_MS } from "./constants";

/** Plays a sound at the new level when the player changes a volume or turns the sound on. */
export function useVolumeSample(): void {
  const { playSound, channels, soundEnabled } = useSound();
  const now = { sfx: volumeOf(channels, "sfx"), ui: volumeOf(channels, "ui"), soundEnabled };
  const before = useRef(now);

  useEffect(() => {
    const { sfx, ui, soundEnabled: wasOn } = before.current;
    before.current = now;
    if (now.sfx !== sfx || (now.soundEnabled && !wasOn)) playSound("hit", { delayMs: SAMPLE_DELAY_MS });
    else if (now.ui !== ui) playSound("select", { delayMs: SAMPLE_DELAY_MS });
  }, [now.sfx, now.ui, now.soundEnabled]);
}
