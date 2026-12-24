import { useEffect, useRef } from "react";
import { useSettings, useSound } from "@/shared/providers";
import { TEXT_SPEEDS } from "@/shared/lib/settings";
import { prefersReducedMotion } from "@/shared/lib/utils";
import type { Typewriter } from "@/shared/hooks/useTypewriter";
import { TYPE_GAP_MS } from "./constants";

/** A soft key sound while a text types itself. */
export function useTypingSound({ done, progress }: Pick<Typewriter, "done" | "progress">): void {
  const { playSound } = useSound();
  const { settings } = useSettings();
  const last = useRef(0);

  useEffect(() => {
    // Browsers keep the page silent, and complain, until the player taps or presses something.
    if (done || TEXT_SPEEDS[settings.textSpeed] === 0 || prefersReducedMotion() || navigator.userActivation?.hasBeenActive === false) return;
    const now = performance.now();
    if (now - last.current < TYPE_GAP_MS) return;
    last.current = now;
    playSound("type");
  }, [progress, done]); // each new letter
}
