import { useEffect, useRef, type RefObject } from "react";
import { playScenes, readEffects, SOUND_GAP_MS, soundsToPlay, type Element } from "@/shared/lib/effects";
import type { HistoryLine } from "@/app/providers";
import { useSettings, useSound } from "@/shared/providers";
import { prefersReducedMotion } from "@/shared/lib/utils";

/** Sounds and moves the screen for each history line once it is typed (`typedId`: the last one that is). */
export function useLineEffects(
  history: readonly HistoryLine[],
  typedId: number,
  screenRef: RefObject<HTMLElement | null>,
  columnRef: RefObject<HTMLElement | null>,
): void {
  const { playSound } = useSound();
  const { settings } = useSettings();
  const played = useRef(-1);
  const cast = useRef<Element | undefined>(undefined);

  useEffect(() => {
    if (typedId <= played.current) return;
    const lines = history.filter((l) => l.id > played.current && l.id <= typedId);
    played.current = typedId;
    const read = readEffects(lines, cast.current);
    cast.current = read.cast;
    soundsToPlay(read.effects).forEach((sound, i) => playSound(sound, { delayMs: i * SOUND_GAP_MS }));
    if (!settings.effects || prefersReducedMotion() || !screenRef.current || !columnRef.current) return;
    playScenes(screenRef.current, columnRef.current, read.effects.flatMap((e) => e.scene ?? []));
  }, [typedId]); // each line plays once, when it ends
}
